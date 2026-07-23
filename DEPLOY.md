# 🚀 Deployment Guide — Netlify (frontend) + Render (backend)

Your app is TWO programs, so it deploys to two places:

```
 Netlify  →  the frontend (the visual site people open)
 Render   →  the backend (the API server + database + scheduler)
```

Both have free tiers. You'll need: a **GitHub account**, a **Netlify account**,
and a **Render account** (all free — sign in to Netlify/Render *with* GitHub to
keep it simple).

> ⚠️ **Free-tier honesty:** on Render's free plan the server goes to sleep
> after ~15 minutes of no visitors (first visit takes ~1 min to wake), and the
> SQLite database + uploaded files can be **reset** when it redeploys/restarts.
> Perfect for showing friends; for the class demo, local `npm run dev` is the
> most reliable.

---

## Step 1 — Put the project on GitHub

1. Create an account / sign in at **https://github.com**.
2. Top-right **+** → **New repository** → name it `ai-study-dashboard` →
   keep it **Public** (or Private) → **Create repository** (no README).
3. In Terminal:
   ```bash
   cd ~/Downloads/ai-study-dashboard
   git add -A
   git commit -m "AI Study Dashboard"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/ai-study-dashboard.git
   git push -u origin main
   ```
   (Replace YOUR_USERNAME. GitHub will ask you to sign in the first time.)

## Step 2 — Deploy the BACKEND on Render

1. Go to **https://render.com** → sign up **with GitHub**.
2. Dashboard → **New +** → **Web Service** → connect your GitHub if asked →
   pick the `ai-study-dashboard` repo.
3. Fill in:
   - **Name:** `study-dashboard-api`
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Click **Advanced** → **Add Environment Variable** and add these:
   | Key | Value |
   |---|---|
   | `DATABASE_URL` | `file:./dev.db` |
   | `AI_PROVIDER` | `mock` (or `anthropic` once you have a key) |
   | `ANTHROPIC_API_KEY` | (blank, or your key) |
   | `ANTHROPIC_MODEL` | `claude-sonnet-5` |
   | `FRONTEND_URL` | (leave blank for now — you'll fill it in Step 4) |
   | `GOOGLE_CLIENT_ID` | (your value, if using connectors) |
   | `GOOGLE_CLIENT_SECRET` | (your value, if using connectors) |
   | `GOOGLE_REDIRECT_URI` | `https://study-dashboard-api.onrender.com/api/connectors/google/callback` *(use YOUR real Render URL)* |
5. Click **Create Web Service** and wait for the first deploy (a few minutes).
6. Copy your backend URL from the top of the page — it looks like
   `https://study-dashboard-api.onrender.com`. Test it: open
   `https://YOUR-URL/api/health` — you should see `{"status":"ok",...}`.

## Step 3 — Deploy the FRONTEND on Netlify

1. Go to **https://netlify.com** → sign up **with GitHub**.
2. **Add new site** → **Import an existing project** → **GitHub** → pick
   `ai-study-dashboard`.
3. Fill in:
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `frontend/dist`
4. Click **Add environment variables** → add:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | your Render backend URL (e.g. `https://study-dashboard-api.onrender.com`) — **no trailing slash** |
5. **Deploy site**. When it finishes, Netlify gives you a URL like
   `https://something-random.netlify.app` (you can rename it in
   Site settings → Change site name).

## Step 4 — Point the backend at the frontend

1. Back on **Render** → your service → **Environment** → set
   `FRONTEND_URL` = your Netlify URL (e.g. `https://my-dashboard.netlify.app`,
   no trailing slash) → **Save** (it redeploys automatically).
2. If using Google connectors: in **Google Cloud Console → Credentials →
   your OAuth client**, add a second redirect URI:
   `https://YOUR-RENDER-URL/api/connectors/google/callback`

## Step 5 — Test it! 🎉

Open your Netlify URL. The header dot should say **Connected**. Add an
assignment, try the Coach — you now have a live, shareable web app.

---

### Updating the live site later

Any time the code changes:
```bash
cd ~/Downloads/ai-study-dashboard
git add -A && git commit -m "update" && git push
```
Netlify and Render both redeploy automatically on every push.

### Troubleshooting

| Problem | Fix |
|---|---|
| Frontend loads but says "Backend offline" | `VITE_API_URL` is wrong/missing on Netlify (redeploy after changing), or the Render service is still waking up (~1 min) |
| CORS error in the browser console | `FRONTEND_URL` on Render must exactly match your Netlify URL (https, no trailing slash) |
| Pages 404 on refresh | `netlify.toml` handles this — make sure it was committed |
| Data disappeared | Free-tier reality: Render's disk resets on redeploy/restart |
