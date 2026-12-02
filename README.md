# ClipForge

A clean, modern video utility with a React + Vite frontend and a Flask + yt-dlp backend.

![ClipForge](assets/clipforge-banner.svg)

## Stack
- React, TypeScript and Vite
- Python, Flask and Gunicorn
- yt-dlp for supported media sources
- FFmpeg for media processing

## Project layout
- `app.py` — Flask API and server
- `frontend/` — React application
- `static/` — built frontend assets served by Flask
- `render.yaml` — Render deployment blueprint

## Run locally

### Backend
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

### Frontend development
```bash
cd frontend
npm install
npm run dev
```

## Deploy
See [Deployment guide](docs/DEPLOYMENT.md). The included Render blueprint configures a free web service. Free Render services may spin down after inactivity and are not guaranteed to stay awake 24/7.

## Responsible use
Only process content you own, have permission to use, or are otherwise legally entitled to access. Respect each platform's terms and copyright. Do not use this project to bypass private, restricted, or access-controlled content.

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
No license has been added yet. Until a license is chosen, default copyright rules apply; please ask before reusing or redistributing this project.
