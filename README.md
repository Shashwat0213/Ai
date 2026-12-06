# NEXUS AI

A separate mobile-friendly AI chat interface using OpenRouter. Frontend is a static site; backend is a Node.js service suitable for Render.

## Important security step
The API key previously pasted into chat should be revoked in OpenRouter. Create a replacement key and keep it private. Never put it in `public/config.js`, HTML, JavaScript, GitHub, or a screenshot.

## 1. Create GitHub repository
Create a new public repository named `NEXUS-AI` (or another name you prefer). Upload the contents of this project. Keep `server/`, `public/`, `package.json`, and `.env.example` at the repository root.

## 2. Deploy backend on Render
Create a **New Web Service** and connect this repository.
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Root directory: leave blank

Add these Environment Variables in Render:
- `OPENROUTER_API_KEY` = your newly created OpenRouter key
- `OPENROUTER_SITE_URL` = your GitHub Pages URL
- `OPENROUTER_APP_NAME` = `NEXUS AI`
- `FRONTEND_ORIGIN` = your GitHub Pages origin only, e.g. `https://YOUR-USERNAME.github.io`

Deploy. Test `https://YOUR-RENDER-SERVICE.onrender.com/` and expect JSON with `"status":"online"`.

## 3. Connect frontend to backend
Edit `public/config.js`. Replace `https://YOUR-RENDER-SERVICE.onrender.com` with your actual Render service URL. Do not add a trailing slash. Commit the change.

## 4. Publish frontend on GitHub Pages
In repository Settings → Pages:
- Source: Deploy from a branch
- Branch: `main`
- Folder: `/public`
Save and wait for deployment. Your website URL will look like `https://YOUR-USERNAME.github.io/NEXUS-AI/`.

Then update Render's `OPENROUTER_SITE_URL` and `FRONTEND_ORIGIN` with the actual Pages URL/origin if needed, and redeploy.

## Features
- Free-model list fetched from OpenRouter's public model catalogue (zero listed prompt and completion prices)
- Model selector and chat interface
- Local chat history, new chat, copy response
- Light/dark theme, voice dictation where browser supports it
- Responsive mobile layout and installable PWA shell

Model availability and free quotas are controlled by OpenRouter and individual providers. A model marked free can still have usage limits or temporary availability issues.
