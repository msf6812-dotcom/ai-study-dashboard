# 🔑 Google Setup Guide (Classroom + Gmail import)

This turns on the **Import** page. It takes about 15–20 minutes. You'll need to
be signed in to your Google account. Every click is listed — follow in order.

> 💡 If your school Google account is managed (locked down) by your school,
> use a personal Google account instead.

---

## Part 1 — Create a Google Cloud project

1. Go to **https://console.cloud.google.com** and sign in.
2. If it's your first time, accept the terms.
3. At the very top-left, click the **project dropdown** (it may say
   "Select a project"), then click **NEW PROJECT**.
4. Project name: `ai-study-dashboard` → click **CREATE**.
5. Wait a few seconds, then use that same dropdown to **select** your new
   project (make sure its name shows at the top of the page).

## Part 2 — Turn on the two APIs

6. In the search bar at the top, type **Google Classroom API** → click it →
   click the blue **ENABLE** button.
7. Search again for **Gmail API** → click it → click **ENABLE**.

## Part 3 — The consent screen (what users see when logging in)

8. In the left menu (or search), open **APIs & Services → OAuth consent screen**.
9. If asked to "Get started": App name: `AI Study Dashboard` · User support
   email: your email → **Next**.
10. Audience: choose **External** → **Next** → contact email: your email →
    **Next** → agree → **Create**.
11. You do NOT need to add scopes here — leave everything default.
12. Find **Audience** (left menu) → under **Test users** click
    **+ ADD USERS** → type YOUR Google email → **SAVE**.
    ⚠️ This step is required — only emails listed here can log in while the
    app is in "Testing" mode (which is fine for a personal project).

## Part 4 — Create the login keys (OAuth Client ID)

13. Go to **APIs & Services → Credentials**.
14. Click **+ CREATE CREDENTIALS** (top) → **OAuth client ID**.
15. Application type: **Web application**.
16. Name: `study-dashboard-web`.
17. Under **Authorized redirect URIs** click **+ ADD URI** and paste EXACTLY:
    ```
    http://localhost:4000/api/connectors/google/callback
    ```
    (When the app is deployed, you'll come back and add a second URI:
    `https://YOUR-BACKEND.onrender.com/api/connectors/google/callback`)
18. Click **CREATE**.
19. A popup shows your **Client ID** (ends in `.apps.googleusercontent.com`)
    and **Client secret**. Keep this window open (or click the download icon).

## Part 5 — Put the keys into the app

20. Open the file `backend/.env` in your project (Downloads →
    ai-study-dashboard → backend → .env — open it with TextEdit/VS Code).
21. Fill in these two lines (paste your real values after the `=`):
    ```
    GOOGLE_CLIENT_ID=your-client-id-here.apps.googleusercontent.com
    GOOGLE_CLIENT_SECRET=your-client-secret-here
    ```
22. Save the file, then restart the app (`Ctrl+C` in the terminal, then
    `npm run dev` again — or ask Claude to restart it).

## Part 6 — Connect!

23. Open the app → **Import** tab → click **Connect Google** → choose your
    account → Google will warn "app isn't verified" (normal for test mode) →
    click **Continue** → approve the read-only permissions.
24. You'll land back in the app: **✅ Connected!** Now try
    **Import from Classroom** and **Scan Gmail**.

---

### Troubleshooting

| Problem | Fix |
|---|---|
| "Access blocked: app not verified" with no Continue option | Add your email as a **Test user** (step 12) |
| "redirect_uri_mismatch" | The URI in step 17 must match EXACTLY (http, port 4000, no trailing slash) |
| "Google is not configured yet" in the app | The `.env` values aren't saved, or the backend wasn't restarted |
| Classroom import finds nothing | Your account has no active Classroom courses — ask to test with a class, or use Gmail scan |
