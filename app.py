from flask import Flask, request, jsonify, send_file
import yt_dlp
import os
import glob
import re
import threading
import uuid
from urllib.parse import urlparse, parse_qs

app = Flask(__name__, static_folder='static', static_url_path='')
DOWNLOAD_DIR = './downloads'
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

JOBS = {}
LOCK = threading.Lock()


def is_valid_youtube_url(url):
    """Accept standard public YouTube URLs, including youtu.be share links with tracking parameters."""
    if not isinstance(url, str) or not url.strip():
        return False
    candidate = url.strip()
    if "://" not in candidate:
        candidate = "https://" + candidate
    try:
        parsed = urlparse(candidate)
        host = (parsed.hostname or "").lower()
        if host not in {"youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"}:
            return False
        if host in {"youtu.be", "www.youtu.be"}:
            return bool(parsed.path.strip("/"))
        if parsed.path == "/watch":
            return bool(parse_qs(parsed.query).get("v", [""])[0])
        parts = [part for part in parsed.path.split("/") if part]
        return len(parts) >= 2 and parts[0] in {"shorts", "embed", "live"} and bool(parts[1])
    except (TypeError, ValueError):
        return False


def friendly_youtube_error(error):
    """Return safe, actionable messages for common YouTube extraction failures."""
    message = str(error)
    lowered = message.lower()
    if "sign in to confirm" in lowered or "not a bot" in lowered or "confirm you're not a bot" in lowered:
        return ("YouTube is asking this server to verify it's not a bot. "
                "This video can't be processed from ClipForge's server right now. "
                "No cookies or account sign-in are collected. Try again later, "
                "or use the platform's official download option for content you own.")
    if "private video" in lowered or "private" in lowered and "video" in lowered:
        return "This video is private or restricted and can't be accessed by ClipForge."
    if "video unavailable" in lowered or "unavailable" in lowered:
        return "This video is unavailable to ClipForge. Check the link and its access settings."
    if "unsupported url" in lowered:
        return "This video link format isn't supported. Paste a standard YouTube watch, Shorts, or youtu.be link."
    return "ClipForge couldn't process this video. It may be unavailable or temporarily blocked by YouTube."


@app.route('/')
def index():
    return app.send_static_file('index.html')


@app.route('/api/health')
def health():
    return jsonify({"ok": True, "service": "ClipForge API"}), 200


@app.route('/api/video_info', methods=['POST'])
def video_info():
    url = (request.get_json() or {}).get('url')
    if not url or not is_valid_youtube_url(url):
        return jsonify({"error": "Invalid or missing YouTube URL."}), 400
    try:
        with yt_dlp.YoutubeDL({'quiet': True, 'no_warnings': True}) as ydl:
            info = ydl.extract_info(url, download=False)
        heights = {f['height'] for f in info.get('formats', []) if f.get('ext') == 'mp4' and f.get('height')}
        return jsonify({
            "title": info.get('title'),
            "author": info.get('uploader'),
            "length": info.get('duration'),
            "views": info.get('view_count'),
            "publish_date": info.get('upload_date'),
            "thumbnail": info.get('thumbnail'),
            "resolutions": [f"{h}p" for h in sorted(heights, reverse=True)],
        }), 200
    except Exception as e:
        return jsonify({"error": friendly_youtube_error(e)}), 502


def run_download(job_id, url, height):
    job = JOBS[job_id]
    finished = [0]

    def hook(d):
        if d['status'] == 'downloading':
            total = d.get('total_bytes') or d.get('total_bytes_estimate') or 0
            frac = (d.get('downloaded_bytes', 0) / total) if total else 0
            base, span = (0, 85) if finished[0] == 0 else (85, 10)
            with LOCK:
                job['status'] = 'downloading'
                job['percent'] = round(base + frac * span, 1)
        elif d['status'] == 'finished':
            finished[0] += 1
            with LOCK:
                job['percent'] = 85 if finished[0] == 1 else 95

    def pp_hook(d):
        if d['status'] == 'started':
            with LOCK:
                job['status'] = 'merging'
                job['percent'] = max(job['percent'], 96)

    try:
        opts = {
            'format': f"bestvideo[height<={height}][ext=mp4]+bestaudio[ext=m4a]/best[height<={height}][ext=mp4]/best",
            'outtmpl': f'{DOWNLOAD_DIR}/%(id)s_%(height)sp.%(ext)s',
            'merge_output_format': 'mp4',
            'quiet': True,
            'no_warnings': True,
            'progress_hooks': [hook],
            'postprocessor_hooks': [pp_hook],
        }
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
            video_id = info.get('id')
        files = [f for f in glob.glob(f"{DOWNLOAD_DIR}/{video_id}_{height}p*.mp4")] or glob.glob(f"{DOWNLOAD_DIR}/{video_id}*")
        if not files:
            raise RuntimeError("File not found after download.")
        safe_title = "".join(x for x in info.get('title', 'video') if x.isalnum() or x in (' ', '.', '_')).rstrip()
        with LOCK:
            job.update(file=max(files, key=os.path.getsize), name=f"{safe_title}_{height}p.mp4",
                       status='done', percent=100)
    except Exception as e:
        with LOCK:
            job.update(status='error', error=friendly_youtube_error(e))


@app.route('/api/download/start', methods=['POST'])
def download_start():
    data = request.get_json() or {}
    url, resolution = data.get('url'), data.get('resolution', '')
    if not url or not is_valid_youtube_url(url):
        return jsonify({"error": "Invalid or missing YouTube URL."}), 400
    m = re.fullmatch(r"(\d{3,4})p", resolution)
    if not m:
        return jsonify({"error": "Invalid resolution."}), 400
    job_id = uuid.uuid4().hex
    JOBS[job_id] = {'status': 'starting', 'percent': 0, 'error': None, 'file': None, 'name': None}
    threading.Thread(target=run_download, args=(job_id, url, m.group(1)), daemon=True).start()
    return jsonify({"job_id": job_id}), 202


@app.route('/api/progress/<job_id>')
def progress(job_id):
    job = JOBS.get(job_id)
    if not job:
        return jsonify({"error": "Unknown job."}), 404
    with LOCK:
        return jsonify({k: job[k] for k in ('status', 'percent', 'error')})


@app.route('/api/file/<job_id>')
def get_file(job_id):
    job = JOBS.get(job_id)
    if not job or job['status'] != 'done':
        return jsonify({"error": "File not ready."}), 404
    return send_file(job['file'], as_attachment=True, download_name=job['name'])


if __name__ == '__main__':
    app.run(debug=True, port=5000)
