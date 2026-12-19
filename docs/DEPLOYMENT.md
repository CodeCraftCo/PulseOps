# Deploying PulseOps: MongoDB Atlas + Render + Vercel

All three have free tiers. Total time: about 45 minutes the first time.

```
 Visitor's browser ──► Vercel (React site) ──/api/* proxied──► Render (Express API) ──► MongoDB Atlas
```

> **Honesty note:** I could build and test the application locally, but I could not test it on real Render and Vercel accounts. The settings below follow those services' documented behaviour; use the verification steps in Section 8 to confirm everything on your own deployment, and tell me about anything that behaves differently.

## 0. Before you start

- [ ] The app works locally (Running Guide sections 10–15).
- [ ] The code is on GitHub (Running Guide section 21) and `.env` files are **not** in the repository.
- [ ] You have accounts at GitHub, MongoDB Atlas, Render and Vercel (sign up with GitHub for both Render and Vercel; it makes connecting the repository automatic).

## 1. Database (MongoDB Atlas)

You can reuse your development cluster, but a separate production database is cleaner. The simplest way to get one: keep the same cluster and use a different database name in the connection string (for example `/pulseops_prod` instead of `/pulseops`). MongoDB creates it automatically.

1. **Database Access:** make sure the database user has a **strong password** (random, 16+ characters, letters and numbers).
2. **Network Access → Add IP Address → Allow Access From Anywhere (`0.0.0.0/0`)** → Confirm. Render's outgoing IP addresses change, so a fixed IP cannot be whitelisted on the free plan. This is acceptable only because the database still requires the strong password.
3. Prepare the production connection string as in Running Guide section 7 (with the database name in it). Keep it in a private note.

## 2. Generate production secrets

Make a **new** `JWT_SECRET` for production (never reuse your local one):

```powershell
PS> node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Choose a strong production admin email and password.

## 3. Backend on Render

1. Sign in at **https://render.com** → **New +** → **Web Service**.
2. Connect your GitHub account and choose the `PulseOps` repository.
3. Settings:

| Setting | Value |
|---|---|
| Name | `pulseops-api` (becomes part of the URL) |
| Region | Closest to you / to your database |
| Branch | `main` |
| **Root Directory** | `server` |
| Runtime | Node |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| Instance type | Free |

4. **Environment Variables** (Add Environment Variable for each):

| Key | Value |
|---|---|
| `NODE_ENV` | `production` (turns on secure cookies and hides error stack traces) |
| `MONGODB_URI` | your production connection string |
| `JWT_SECRET` | the new secret from step 2 |
| `CLIENT_URL` | leave a placeholder now (`https://placeholder.example`); you set the real Vercel address in step 5 |
| `TRUST_PROXY_HOPS` | `2` if you follow the recommended cookie setup in step 6 (Option A); otherwise `1` |
| `DEDUPE_WINDOW_MINUTES` | `30` |
| `NODE_VERSION` | `20` (optional, pins the Node version) |

Do **not** set `PORT`; Render provides it and the app reads it automatically. `ADMIN_*` variables are only needed when you run the seed script, which you do from your own computer (step 7).

5. Click **Create Web Service**. Watch the **Logs** tab. A successful start ends with:

```
MongoDB connected: ac-xxxxxxx-shard-00-01.abcde.mongodb.net/pulseops_prod
PulseOps API running on http://localhost:10000 (production)
```

(The port number is chosen by Render and the word "localhost" in that message is just text.)

6. Copy the service URL at the top, like `https://pulseops-api.onrender.com`. Test **`https://pulseops-api.onrender.com/api/health`** in your browser. Expected:

```json
{"success":true,"status":"ok","database":"connected","timestamp":"..."}
```

**Free plan behaviour:** the service sleeps after about 15 minutes without traffic, and the first request afterwards can take about a minute. That is normal. Open the health URL to wake it up before a demo.

## 4. Frontend on Vercel

1. Sign in at **https://vercel.com** → **Add New… → Project** → import the `PulseOps` repository.
2. Settings:

| Setting | Value |
|---|---|
| **Root Directory** | `client` (click Edit and choose the folder) |
| Framework Preset | **Vite** (auto-detected) |
| Build Command | `npm run build` (default) |
| Output Directory | `dist` (default) |

3. **Environment Variables:**

| Key | Value |
|---|---|
| `VITE_API_URL` | **Option A (recommended, see step 6):** `/api`  ·  **Option B:** `https://pulseops-api.onrender.com/api` |

Environment variables for Vite are baked in when the site is **built**, so after changing one you must **redeploy** (Deployments → ⋯ → Redeploy).

4. Click **Deploy**. When it finishes you get an address like `https://pulseops.vercel.app`.

The file `client/vercel.json` is already in the project. It makes addresses such as `/status` and `/incidents/123` work when opened directly or refreshed (without it Vercel returns a 404 for any page except `/`).

## 5. Connect the two (CORS)

The backend only accepts browser requests from addresses listed in `CLIENT_URL`.

1. Render → your service → **Environment** → set `CLIENT_URL` to your exact Vercel address, for example `https://pulseops.vercel.app`. A trailing slash is removed automatically. Several addresses can be separated by commas (useful if you also want `http://localhost:5173` to work against production).
2. Save. Render redeploys automatically.

## 6. Make login cookies work between Vercel and Render

PulseOps logs users in with an **HTTP-only cookie**. Vercel (`xxx.vercel.app`) and Render (`yyy.onrender.com`) are different websites, so a cookie set by Render is a **third-party cookie** from the page's point of view. The app already sends it correctly (`SameSite=None; Secure; HttpOnly` in production), and that works in many desktop browsers. But **Safari, Firefox strict mode, Chrome incognito and other privacy settings block third-party cookies**, and then login appears to succeed and the next page behaves as logged out.

Choose one:

### Option A (recommended): let Vercel forward `/api` to Render

The browser then only talks to one address (your Vercel site), so the cookie is first-party and always works.

1. Edit **`client/vercel.json`** and replace it with (use your real Render address):

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://pulseops-api.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

The order matters: the `/api` rule must come first.

2. On Vercel set `VITE_API_URL` = `/api` and redeploy.
3. On Render set `TRUST_PROXY_HOPS` = `2`. Reason: requests now pass through two servers (Vercel then Render). With the default of 1, the backend would think every visitor has Vercel's IP address and all users would share one rate-limit allowance.
4. Push the changes to GitHub (`git add .`, `git commit`, `git push`); both services redeploy.

Your apps that send alerts can still call the Render address directly (`https://pulseops-api.onrender.com/api/alerts/ingest`); they use an API key, not the cookie.

### Option B: call Render directly (simplest, but cookie caveat)

Set `VITE_API_URL` to `https://pulseops-api.onrender.com/api`, keep `TRUST_PROXY_HOPS=1`. Works in browsers that allow third-party cookies. Fine for a quick demo; test it in a private window before relying on it.

### Option C: one custom domain

If you own a domain, put the site at `app.yourdomain.com` and the API at `api.yourdomain.com` (both Vercel and Render support custom domains). They are the same "site", so the cookie is first-party without any proxy. Use Option B's settings with your custom API address.

## 7. Create the production admin

Render's free plan has no shell, so run the seed script **from your own computer**, aimed at the production database. In PowerShell inside the `server` folder (values set this way take priority over `.env`, and disappear when you close the window):

```powershell
PS C:\Projects\PulseOps\server> $env:MONGODB_URI = "your-production-connection-string"
PS C:\Projects\PulseOps\server> $env:ADMIN_NAME = "Your Name"
PS C:\Projects\PulseOps\server> $env:ADMIN_EMAIL = "you@example.com"
PS C:\Projects\PulseOps\server> $env:ADMIN_PASSWORD = "a-strong-password-1"
PS C:\Projects\PulseOps\server> npm run seed
```

Expected: `Admin created: you@example.com`. Do **not** run `seed:demo` against production (it refuses when `NODE_ENV=production`, but locally it would add fake data).

## 8. Verify the deployment

- [ ] `https://<render-address>/api/health` → `status: ok`, `database: connected`.
- [ ] `https://<vercel-address>` shows the login page with no errors (F12 → Console).
- [ ] Log in with the production admin. After logging in, **refresh the page** – you must stay logged in.
- [ ] Repeat the login in a **private/incognito window** (this is the cookie test).
- [ ] Open `https://<vercel-address>/status` directly (not by clicking) – it loads.
- [ ] Create a service, create its alert key, and send an alert to the Render address:

```powershell
PS> Invoke-RestMethod -Method Post -Uri "https://pulseops-api.onrender.com/api/alerts/ingest" -Headers @{ "x-api-key" = "pulse_YOUR_KEY" } -ContentType "application/json" -Body '{"message":"Deployment test alert","source":"deploy-check"}'
```

- [ ] The incident appears in the website; send it again → count becomes 2.
- [ ] Browser DevTools → Application → Cookies: the `token` cookie shows **HttpOnly** and **Secure**.

## 9. Troubleshooting deployments

| Symptom | Likely cause | Fix |
|---|---|---|
| Render logs: `MONGODB_URI is empty` / `JWT_SECRET is missing` | Environment variable not saved | Render → Environment → add it → it redeploys |
| Render logs: `bad auth` or `Server selection timed out` | Wrong DB password, or Atlas Network Access not open | Fix password; add `0.0.0.0/0` in Atlas Network Access |
| Browser console: "blocked by CORS policy" | `CLIENT_URL` does not match the Vercel address | Set it exactly (with `https://`), save, wait for redeploy |
| Website shows "Cannot reach the server" | `VITE_API_URL` wrong, or you did not redeploy after changing it | Fix it, then **Redeploy** on Vercel |
| Login seems to work but you are logged out on the next page | Third-party cookie blocked (Option B) | Use Option A or C |
| Refreshing `/incidents/123` gives a Vercel 404 | `vercel.json` missing | Make sure `client/vercel.json` is committed and the Root Directory is `client` |
| First load takes ~1 minute | Render free plan was asleep | Normal; open the health URL first |
| `429 Too many requests` for everyone | Rate limit seeing one shared IP | Set `TRUST_PROXY_HOPS=2` when using Option A |
| Vercel build fails | Root Directory not set to `client` | Project Settings → General → Root Directory |

## 10. Updating after the first deployment

Edit code → `git add .` → `git commit -m "..."` → `git push`. Both Render and Vercel redeploy automatically from the `main` branch.

## 11. Production safety checklist

- [ ] `NODE_ENV=production` on Render.
- [ ] A new, long `JWT_SECRET` (not the local one).
- [ ] A strong admin password; no demo accounts in the production database.
- [ ] Strong Atlas database password (required because `0.0.0.0/0` is open).
- [ ] No `.env` file in GitHub.
- [ ] If any secret was ever shown in a screenshot, chat or commit: change it.
