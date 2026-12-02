# Deploying ClipForge on Render

1. Push the complete project to GitHub.
2. In Render, choose **New + → Blueprint** and connect this repository.
3. Review the service settings from `render.yaml`.
4. Deploy and wait for the build to finish.
5. Open the generated `.onrender.com` URL.

The blueprint uses Render's free web-service plan in Singapore. Free services can spin down after 15 minutes without inbound traffic and may take time to wake up. They are not suitable for guaranteed 24/7 uptime.

The service filesystem is ephemeral. Do not rely on local files or in-memory job state surviving restarts. For production use, move persistent files to object storage and job state to a managed database/queue. Check current Render pricing and limits before upgrading.
