import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Link as LinkIcon, Search, Youtube } from "lucide-react";
import DrapeBackground from "@/components/drape-background";
import { GlowButton } from "@/components/glow-button";
import { LabeledProgressIndicator } from "@/components/labeled-progress-indicator";
import { Footer } from "@/components/footer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/select";

interface VideoInfo {
  title: string; author: string; length: number; views: number;
  publish_date: string; thumbnail: string; resolutions: string[];
}
type Phase = "idle" | "analyzing" | "downloading";
type Notice = { kind: "error" | "success"; text: string } | null;
const ANALYZE_LABELS = ["Contacting YouTube…", "Reading video information…", "Finding available qualities…"];
const DOWNLOAD_LABELS: Record<string, string[]> = {
  starting: ["Starting download…"], downloading: ["Downloading video…", "Downloading audio…"],
  merging: ["Merging video & audio…"], done: ["Ready!"],
};
const fmtDuration = (s: number) => {
  if (!s) return "Unknown";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
};
const fmtDate = (d: string) => (/^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : d || "Unknown");
async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}
export default function App() {
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [resolution, setResolution] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("starting");
  const [notice, setNotice] = useState<Notice>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const busy = phase !== "idle";
  const analyze = async () => {
    if (!url.trim()) return setNotice({ kind: "error", text: "Please enter a valid YouTube URL." });
    setNotice(null); setInfo(null); setResolution(null); setProgress(4); setPhase("analyzing");
    timer.current = window.setInterval(() => setProgress((p) => p + (90 - p) * 0.06), 250);
    try {
      const data = await api<VideoInfo>("/api/video_info", { url: url.trim() });
      if (!data.resolutions.length) setNotice({ kind: "error", text: "No video streams found for this URL." });
      else { setInfo(data); setResolution(data.resolutions[0]); }
    } catch (e) { setNotice({ kind: "error", text: (e as Error).message }); }
    finally { window.clearInterval(timer.current); setProgress(100); window.setTimeout(() => setPhase("idle"), 400); }
  };
  const download = async () => {
    if (!resolution) return setNotice({ kind: "error", text: "Please select a quality first." });
    setNotice(null); setProgress(0); setStage("starting"); setPhase("downloading");
    try {
      const { job_id } = await api<{ job_id: string }>("/api/download/start", { url: url.trim(), resolution });
      await new Promise<void>((resolve, reject) => {
        timer.current = window.setInterval(async () => {
          try {
            const s = await api<{ status: string; percent: number; error?: string }>(`/api/progress/${job_id}`);
            setProgress(s.percent); setStage(s.status);
            if (s.status === "error") { window.clearInterval(timer.current); reject(new Error(s.error || "Download failed")); }
            if (s.status === "done") { window.clearInterval(timer.current); resolve(); }
          } catch (e) { window.clearInterval(timer.current); reject(e); }
        }, 600);
      });
      const a = document.createElement("a"); a.href = `/api/file/${job_id}`;
      document.body.appendChild(a); a.click(); a.remove();
      setNotice({ kind: "success", text: "Download started successfully!" });
    } catch (e) { setNotice({ kind: "error", text: (e as Error).message }); }
    finally { window.setTimeout(() => setPhase("idle"), 600); }
  };
  const labels = useMemo(() => phase === "analyzing" ? ANALYZE_LABELS : DOWNLOAD_LABELS[stage] ?? DOWNLOAD_LABELS.starting, [phase, stage]);
  return (
    <DrapeBackground className="min-h-screen items-start justify-center px-4 py-12">
      <div className="relative z-10 w-full max-w-3xl">
        <div className="rounded-xl border border-border bg-popover/85 p-6 shadow-lg backdrop-blur-md sm:p-10">
          <h1 className="mb-8 flex items-center justify-center gap-3 text-2xl font-semibold">
            <Youtube className="size-7 text-red-600" /> ClipForge
          </h1>
          <label htmlFor="url" className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <LinkIcon className="size-3.5" /> Video URL
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="url" value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy}
              onKeyDown={(e) => e.key === "Enter" && !busy && analyze()}
              placeholder="Paste a supported video URL"
              className="h-9 min-w-0 flex-1 rounded-md bg-transparent px-3 text-sm inset-ring-1 inset-ring-border outline-none focus-visible:ring-3 focus-visible:ring-focus-ring focus-visible:inset-ring-ring disabled:opacity-50" />
            <GlowButton onClick={analyze} disabled={busy}><Search className="size-4" /> Analyze</GlowButton>
          </div>
          {busy && <div className="mt-8"><LabeledProgressIndicator labels={labels} progress={`${Math.round(progress)}%`} intervalMs={1800} /><p className="mt-2 text-center text-xs text-muted-foreground">{Math.round(progress)}%</p></div>}
          {notice && <div className={`mt-6 rounded-md px-4 py-3 text-sm ${notice.kind === "error" ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-green-500/10 text-green-700 dark:text-green-400"}`}>{notice.text}</div>}
          {info && <div className="mt-8 grid gap-6 rounded-lg border border-border p-5 md:grid-cols-[1fr_2fr]">
            <img src={info.thumbnail} alt="Video thumbnail" className="w-full rounded-md border border-border" />
            <div>
              <h2 className="mb-4 text-base font-bold">{info.title}</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {([["Author", info.author], ["Duration", fmtDuration(info.length)], ["Views", new Intl.NumberFormat("en-US").format(info.views ?? 0)], ["Published", fmtDate(info.publish_date)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <div className="mt-5 border-t border-border pt-4">
                <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Select Quality</div>
                <div className="flex flex-wrap items-center gap-3">
                  <Select value={resolution} onValueChange={(v) => setResolution(v as string)} disabled={busy}>
                    <SelectTrigger className="w-40"><SelectValue placeholder="Choose quality…" /></SelectTrigger>
                    <SelectContent>{info.resolutions.map((r) => <SelectItem key={r} value={r}>{r} MP4</SelectItem>)}</SelectContent>
                  </Select>
                  <GlowButton onClick={download} disabled={busy || !resolution}><Download className="size-4" /> Download</GlowButton>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Video and audio tracks are merged automatically.</p>
              </div>
            </div>
          </div>}
        </div>
        <Footer />
      </div>
    </DrapeBackground>
  );
}
