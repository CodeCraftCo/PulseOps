# PulseOps – Beginner's Running Guide (Windows)

This guide takes you from a blank Windows computer to a working PulseOps application, test results, a deployed website, and a GitHub repository. You do not need to know MongoDB, npm, or environment variables beforehand – each is explained when it first appears.

**How to read this guide**
- Text in a grey box starting with `PS>` is a **PowerShell command**. Type (or paste) everything after `PS>` and press **Enter**. You do not type the `PS>` part.
- "Expected output" boxes show what a successful run looks like. Small differences (version numbers, timings, IDs) are normal.
- If something goes wrong, jump to **Section 18 – Common errors**. Every error there has a cause and step-by-step fix.

**The 10-second picture.** PulseOps has three parts that run at the same time:

| Part | What it is | Where it runs | Address |
|---|---|---|---|
| Database | MongoDB Atlas – stores users, services, incidents | In the cloud (free) | (private connection string) |
| **Backend** | Node.js + Express – the API | Your computer | http://localhost:5000 |
| **Frontend** | React – the website you click on | Your computer | http://localhost:5173 |

You will use **two terminals** while developing: **Terminal 1 = backend**, **Terminal 2 = frontend**. A third terminal is handy for one-off commands (tests, seeding, Git). Never close Terminal 1 or 2 while you are using the app – closing one stops that part.

---

## Contents
1. [Required software](#1-required-software)
2. [Install Node.js and npm](#2-install-nodejs-and-npm)
3. [Install Visual Studio Code](#3-install-visual-studio-code)
4. [Install and configure the Code0 extension](#4-install-and-configure-the-code0-extension)
5. [Create a MongoDB Atlas account](#5-create-a-mongodb-atlas-account)
6. [Create a MongoDB database](#6-create-a-mongodb-database)
7. [Get the MongoDB connection string](#7-get-the-mongodb-connection-string)
8. [Configure environment variables](#8-configure-environment-variables)
9. [Install the project dependencies](#9-install-the-project-dependencies)
10. [Start the backend server](#10-start-the-backend-server)
11. [Start the React frontend](#11-start-the-react-frontend)
12. [Which URLs to open](#12-which-urls-to-open)
13. [Create the first admin account](#13-create-the-first-admin-account)
14. [Log in](#14-log-in)
15. [Test every major feature](#15-test-every-major-feature)
16. [Run the backend (and frontend) tests](#16-run-the-automated-tests)
17. [Use the Postman collection](#17-use-the-postman-collection)
18. [Common errors and how to fix them](#18-common-errors-and-how-to-fix-them)
19. [Build the production frontend](#19-build-the-production-frontend)
20. [Deploy the application](#20-deploy-the-application)
21. [Push the project to GitHub](#21-push-the-project-to-github)
22. [Final verification checklist](#22-final-verification-checklist)
23. [Interview preparation](#23-interview-preparation)

---

## 1. Required software

| Software | Why you need it | Cost |
|---|---|---|
| **Node.js** (LTS version 20 or 22) | Runs the backend and the build tools. Includes **npm**, the package installer | Free |
| **Visual Studio Code** | The editor where you open the project and use the built-in terminal | Free |
| **Git** | Saves versions of your code and uploads it to GitHub | Free |
| **A web browser** (Chrome or Edge) | To use the app and its developer tools | Free |
| **MongoDB Atlas account** | A free online database | Free (M0 tier) |
| **Postman** (optional) | To test the API without the website | Free |
| **GitHub account** | To store your code online | Free |
| **Render and Vercel accounts** | Only for deployment (Section 20) | Free tiers |

Check your Windows version: PulseOps runs on Windows 10 and 11.

---

## 2. Install Node.js and npm

1. Go to **https://nodejs.org** and click the button labelled **LTS** (Long Term Support).
2. Run the downloaded installer. Click **Next** on every screen and keep the default options. If it offers "Automatically install the necessary tools", you can leave it **unticked**.
3. **Close and reopen** any terminal or VS Code window you had open (they only notice new programs after restarting).
4. Open **PowerShell** (press the Windows key, type `PowerShell`, press Enter) and check:

```powershell
PS> node -v
PS> npm -v
```

Expected output (your numbers may differ, but Node must be v18 or higher):

```
v22.11.0
10.9.0
```

**If PowerShell says `node : The term 'node' is not recognized`** → see error E1 in Section 18.

**One-time PowerShell setting.** Windows sometimes blocks npm's helper scripts. Run this once:

```powershell
PS> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Type `Y` and press Enter if asked. This only affects your own user account.

---

## 3. Install Visual Studio Code

1. Go to **https://code.visualstudio.com** → **Download for Windows** → run the installer.
2. On the "Select Additional Tasks" screen, tick **Add "Open with Code" action to Windows Explorer file context menu** and **Add to PATH**.
3. Finish and start VS Code.

**Open the project**
1. Unzip the PulseOps project to a simple folder such as `C:\Projects\PulseOps` (avoid folders with very long names or that sync with OneDrive).
2. In VS Code: **File → Open Folder…** → choose the `PulseOps` folder (the one that contains `client`, `server` and `README.md`) → **Select Folder**.
3. If asked "Do you trust the authors?", click **Yes, I trust the authors**.

**Open a terminal inside VS Code:** menu **Terminal → New Terminal** (or press ``Ctrl + ` ``). It opens at the bottom, already inside the `PulseOps` folder, using PowerShell. Use the **+** button to open more terminals and the dropdown next to it to switch between them. Right-click a terminal tab → **Rename** helps (call them `backend`, `frontend`, `commands`).

Check you are in the right folder:

```powershell
PS C:\Projects\PulseOps> dir
```

You should see `client`, `server`, `docs`, `package.json`, `README.md`.

---

## 4. Install and configure the Code0 extension

> **Honest note:** I could not verify the details of the Code0 extension, so these steps are the standard way to install any VS Code extension. Follow the extension's own page for sign-in or setup instructions, because they may differ from what I describe. PulseOps runs perfectly without it.

1. In VS Code press **Ctrl + Shift + X** (Extensions panel).
2. Search for **Code0**.
3. Click the result published by the official Code0 publisher → **Install**. Check the publisher name and the number of installs before installing anything.
4. Open the extension's **Details** tab and follow its setup steps (usually signing in or entering a key from its website). Do not paste secrets such as your MongoDB password or `.env` contents into any AI tool.
5. If you cannot find it in the Extensions panel, check that your VS Code is up to date (**Help → Check for Updates**) and read the instructions given by whoever asked you to use it.

If you use Code0 (or any AI assistant) while working on this project, record what you really did in `docs/ai-usage.md`. Only write what actually happened.

---

## 5. Create a MongoDB Atlas account

MongoDB Atlas is a database hosted by MongoDB. The free tier ("M0") is enough for this project.

1. Go to **https://www.mongodb.com/cloud/atlas/register**.
2. Sign up with Google or with an email and password. Verify your email if asked.
3. If it asks questions about your goals, choose anything; they do not affect the setup.
4. You will see a dashboard. The names of buttons below may look slightly different if Atlas updates its design, but the steps are the same.

---

## 6. Create a MongoDB database

An Atlas **cluster** is the server that hosts your databases. You create a cluster, then a database user, then allow your computer to connect.

**6.1 Create the cluster**
1. Click **Create** (or **Build a Database**).
2. Choose **M0 – Free**.
3. Provider: **AWS** (any works). Region: choose one close to you (for India, **Mumbai (ap-south-1)** is the closest).
4. Name it `Cluster0` (default) → **Create Deployment**. It takes 1–3 minutes.

**6.2 Create a database user** (this is the username and password your *application* uses – not your Atlas login)
1. If a "Connect to Cluster0" pop-up shows, create the user there. Otherwise open **Database Access** in the left menu → **Add New Database User**.
2. Authentication method: **Password**.
3. Username: `pulseops_user`. Password: click **Autogenerate Secure Password**, then **Copy** and paste it somewhere safe (a Notepad file outside the project). *Tip: use only letters and numbers to avoid problems with special characters.*
4. **Database User Privileges** → **Built-in Role** → choose **Read and write to any database**.
5. Click **Add User**.

**6.3 Allow your computer to connect**
1. Left menu → **Network Access** → **Add IP Address**.
2. Click **Add Current IP Address** → **Confirm**.
3. Your home IP can change. If the connection stops working later, come back and add it again. For learning projects you may instead choose **Allow Access From Anywhere** (`0.0.0.0/0`). That is convenient but less secure, so only do it with a strong database password. You will need it for Render anyway (Section 20).

**6.4 About the database itself.** You do **not** need to create the `pulseops` database or its collections by hand. MongoDB creates a database the first time something is saved into it. When you run the seed script in Section 13, Atlas creates the `pulseops` database and the `users` collection. Later you can look at them: **Database → Browse Collections**.

---

## 7. Get the MongoDB connection string

The connection string is one long line that tells the backend where the database is and how to log in.

1. In Atlas, **Database** (left menu) → on your cluster click **Connect**.
2. Choose **Drivers**. Driver: **Node.js**, any recent version.
3. Copy the connection string. It looks like this:

```
mongodb+srv://pulseops_user:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
```

4. **Edit it** in Notepad:
   - Replace `<db_password>` with the real password from step 6.2 (without the `<` `>` symbols).
   - Add the database name `pulseops` right after `.mongodb.net/` and before the `?`.

Final result:

```
mongodb+srv://pulseops_user:MyPassw0rd123@cluster0.abcde.mongodb.net/pulseops?retryWrites=true&w=majority&appName=Cluster0
```

**If your password contains special characters**, they must be "URL-encoded". The easy way is to avoid them. If you already have them:

| Character | Write it as |
|---|---|
| `@` | `%40` |
| `:` | `%3A` |
| `/` | `%2F` |
| `?` | `%3F` |
| `#` | `%23` |
| `%` | `%25` |
| space | `%20` |

Treat this string like a password: never post it in chat, screenshots or GitHub.

---

## 8. Configure environment variables

**Environment variables** are settings (like passwords) kept in a file outside your code so they are never uploaded to GitHub. PulseOps uses one file for the backend and one for the frontend.

**8.1 Create the two files** (run from the `PulseOps` folder):

```powershell
PS> Copy-Item server\.env.example server\.env
PS> Copy-Item client\.env.example client\.env
```

> **Windows warning:** make sure the files are really named `.env` and not `.env.txt`. In File Explorer: **View → Show → File name extensions**. If you see `.env.txt`, rename it. Using `Copy-Item` as above avoids the problem.

**8.2 Generate a secret for login tokens.** Run this and copy the long text it prints:

```powershell
PS> node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Example output (yours will be different – never reuse this one):

```
3f8a1c0d9b7e...(96 characters)...e41b
```

**8.3 Edit `server\.env`** (in VS Code click `server/.env` in the Explorer on the left). Fill it in like this:

```
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb+srv://pulseops_user:MyPassw0rd123@cluster0.abcde.mongodb.net/pulseops?retryWrites=true&w=majority&appName=Cluster0

JWT_SECRET=PASTE_THE_LONG_TEXT_FROM_STEP_8.2

DEDUPE_WINDOW_MINUTES=30
TRUST_PROXY_HOPS=1
CLIENT_URL=http://localhost:5173

ADMIN_NAME=Sakshi Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChooseAStrongPassword1
```

- **No spaces** around `=` and **no quotes** are needed.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` are the login you will use for the first admin. Choose your own; the password needs at least 8 characters.
- Save with **Ctrl + S**.

**8.4 Check `client\.env`** – the default is already right for local use:

```
VITE_API_URL=http://localhost:5000/api
```

**Important:** after you change any `.env` file, **restart** the program that reads it (stop with **Ctrl + C**, start again). The programs only read these files when they start.

---

## 9. Install the project dependencies

**Dependencies** are the ready-made libraries PulseOps uses (React, Express, Mongoose…). They are listed in the `package.json` files and downloaded into `node_modules` folders. Run, from the `PulseOps` folder:

```powershell
PS> npm run install-all
```

This installs the root tools, the server's libraries and the client's libraries in one go. It takes a few minutes. Expected output (the numbers will vary):

```
> pulseops@1.0.0 install-all
> npm install && npm install --prefix server && npm install --prefix client

added 30 packages, and audited 31 packages in 6s
...
added 380 packages, and audited 381 packages in 41s
...
added 410 packages, and audited 411 packages in 52s
```

Warnings such as `npm warn deprecated ...` and "x vulnerabilities" messages are common and do not stop the app. Errors in red (`npm ERR!`) do – see Section 18.

---

## 10. Start the backend server

> **Use Terminal 1 for the backend.** Rename it `backend`.

```powershell
PS C:\Projects\PulseOps> cd server
PS C:\Projects\PulseOps\server> npm run dev
```

Expected output:

```
> pulseops-server@1.0.0 dev
> nodemon server.js

[nodemon] 3.1.x
[nodemon] to restart at any time, enter `rs`
[nodemon] watching path(s): *.*
[nodemon] watching extensions: js,mjs,cjs,json
[nodemon] starting `node server.js`
MongoDB connected: ac-xxxxxxx-shard-00-01.abcde.mongodb.net/pulseops
PulseOps API running on http://localhost:5000 (development)
```

The two lines starting with `MongoDB connected` and `PulseOps API running` mean success. `nodemon` restarts the server automatically whenever you save a backend file.

Quick check: open **http://localhost:5000/api/health** in your browser. You should see:

```json
{"success":true,"status":"ok","database":"connected","timestamp":"2026-..."}
```

**Leave this terminal running.** To stop the server later, click in the terminal and press **Ctrl + C**.

If you see `Failed to start server: ...` → Section 18 (E3–E8).

---

## 11. Start the React frontend

> **Use Terminal 2 for the frontend.** Click the **+** in the VS Code terminal panel to open a new one and rename it `frontend`.

```powershell
PS C:\Projects\PulseOps> cd client
PS C:\Projects\PulseOps\client> npm run dev
```

Expected output:

```
> pulseops-client@1.0.0 dev
> vite

  VITE v5.4.x  ready in 251 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

**Leave this terminal running too.**

*Shortcut:* from the `PulseOps` folder, `npm run dev` starts both parts in one terminal and prints their messages mixed together. It works, but two terminals make problems easier to spot.

---

## 12. Which URLs to open

| URL | What you see |
|---|---|
| **http://localhost:5173** | The PulseOps website (login page) – this is the one you normally use |
| http://localhost:5173/status | The public status page (works without logging in) |
| http://localhost:5000/api/health | Backend health check (JSON text) |
| http://localhost:5000/api/status | Public status data (JSON) |

Port numbers: `5173` = frontend, `5000` = backend. If port 5173 is already used, Vite silently picks 5174, and then login fails with a CORS error – see E9.

---

## 13. Create the first admin account

PulseOps never ships with a built-in password. The first admin is created by a **seed script** that reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `server\.env`. Public registration only ever creates *developers*, so this is the only way to get the first admin.

> **Terminal 3 (commands)**: open a new terminal (**+**), or temporarily use any terminal that is not running the server.

```powershell
PS C:\Projects\PulseOps> cd server
PS C:\Projects\PulseOps\server> npm run seed
```

Expected output:

```
> pulseops-server@1.0.0 seed
> node seed.js

MongoDB connected: ac-xxxxxxx-shard-00-01.abcde.mongodb.net/pulseops
Admin created: admin@example.com
```

Running it again is safe: it prints `Admin already exists: admin@example.com` and changes nothing. (It does **not** change the password of an existing admin – see E12 if you need to.)

**Optional: sample data.** To see a populated dashboard, run:

```powershell
PS C:\Projects\PulseOps\server> npm run seed:demo
```

```
MongoDB connected: ...
Admin already exists: admin@example.com
Demo data created: 2 developers, 4 services, 6 incidents (4 manual, 2 from alerts)
Demo developer password (shown once): Dev1a2b3c4d9
```

**Copy the demo developer password now** – it is random and shown only once. The demo developers are `asha@pulseops.dev` and `ravi@pulseops.dev`. The demo data includes three similar alerts that were grouped into one incident, so you can see duplicate detection immediately. Demo data is refused when `NODE_ENV=production`.

To check in Atlas: **Database → Browse Collections** → database `pulseops` → collection `users`. You will see the admin, and the stored `password` is a long hash starting with `$2`, never the real password.

---

## 14. Log in

1. Open **http://localhost:5173**. You should see the PulseOps login page.
2. Enter the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `server\.env`.
3. Click **Log in**. You land on the dashboard with an **Admin** badge in the top bar.

You can also create developer accounts: **Create an account** on the login page. New accounts are always developers; an admin can promote them on the **Users** page.

---

## 15. Test every major feature

A short guided tour (about 15 minutes). The complete checklist is in `docs/manual-testing-checklist.md`.

1. **Services → Add service.** Name `Checkout API`, environment `production`, owner = yourself. It appears as **Operational**.
2. **Create an alert key.** On the service row click the **key icon** → **Create key** → click the copy button. *You will not see this key again.*
3. **Send an alert.** In a **new** terminal (replace the key):

```powershell
PS> $key = "pulse_PASTE_YOUR_KEY_HERE"
PS> Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/alerts/ingest" -Headers @{ "x-api-key" = $key } -ContentType "application/json" -Body '{"message":"Timeout after 3021ms calling user-db","severity":"medium","source":"my-test"}'
```

Expected output:

```
success message                           data
------- -------                           ----
   True Incident created from alert       @{alertId=...; incidentId=...; deduplicated=False; occurrenceCount=1; severity=medium}
```

4. **See the incident.** Go to **Incidents** – a new incident "Timeout after 3021ms calling user-db" exists. **Services** now shows `Checkout API` as **Degraded**.
5. **Send the same error again with a different number** (this proves duplicate detection):

```powershell
PS> Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/alerts/ingest" -Headers @{ "x-api-key" = $key } -ContentType "application/json" -Body '{"message":"Timeout after 98ms calling user-db","source":"my-test"}'
```

You should see `deduplicated=True; occurrenceCount=2`. Open the incident: **Times seen: 2**, and the **Alerts** page shows both alerts linked to one incident.
6. **Work the incident.** Open it → as admin, assign it to a developer, raise the severity, click **Save changes**. Add an **investigation note**. Watch the **Timeline** record each step with your name and the time.
7. **Resolve it.** Set status to **Resolved** → save. The service returns to **Operational**.
8. **Dashboard** – numbers and charts match what you just did. **Analytics** (admin) shows trends.
9. **Public status page** – open http://localhost:5173/status in a **private window**: services and health only, no incident details.
10. **Developer view** – log in as a developer (in a private window): no **Users** or **Analytics** links, no service management buttons, and they can only update incidents assigned to them.
11. **Logout** and confirm `http://localhost:5173/incidents` sends you back to the login page.

---

## 16. Run the automated tests

> Use Terminal 3 (any terminal that is not running the servers). The servers do **not** need to be running for these tests, and the tests never touch your Atlas data.

**Backend tests (71)**

```powershell
PS C:\Projects\PulseOps> cd server
PS C:\Projects\PulseOps\server> npm test
```

The **first** run downloads a temporary MongoDB program (about 100–200 MB), so it takes a few minutes and Windows Firewall may ask for permission – click **Allow**. Later runs take about 20 seconds. Expected end of output:

```
PASS tests/alerts.test.js
PASS tests/timeline.test.js
PASS tests/status.test.js
PASS tests/fingerprint.test.js
PASS tests/dashboard.test.js
PASS tests/incidents.test.js
PASS tests/users.test.js
PASS tests/services.test.js
PASS tests/auth.test.js
PASS tests/health.test.js

Test Suites: 10 passed, 10 total
Tests:       71 passed, 71 total
```

**Frontend tests (51)**

```powershell
PS C:\Projects\PulseOps> cd client
PS C:\Projects\PulseOps\client> npm test
```

```
 Test Files  6 passed (6)
      Tests  51 passed (51)
```

**Both at once** from the `PulseOps` folder: `npm test`.

If a test fails, read the first red message. It says which test and what it expected. If the first run fails with a timeout while downloading, simply run `npm test` again.

---

## 17. Use the Postman collection

Postman lets you call the API directly, with 61 ready-made requests and automatic checks.

1. Install Postman from **https://www.postman.com/downloads** (free account is fine; or use the web version).
2. Make sure the **backend is running** (Section 10) and the admin exists (Section 13).
3. In Postman: **Import** → drag in both files from the `docs` folder: `PulseOps.postman_collection.json` and `PulseOps.postman_environment.json`.
4. Top-right environment dropdown → choose **PulseOps Local**. Click the **eye** icon next to it → **Edit** → set `adminEmail` and `adminPassword` (the values from your `server\.env`) → **Save**.
5. Left sidebar → hover **PulseOps API** → **⋯** → **Run collection** → **Run PulseOps API**. Keep the order as is.
6. Success looks like every request showing green passed tests; last time it was 61 requests and 88 passed assertions.

To run one request by hand: open it and click **Send**. Postman saves the login cookie automatically, so run **Login as admin** (folder 2) first.

Command-line alternative: `npx newman run docs/PulseOps.postman_collection.json --env-var adminPassword=YOUR_PASSWORD`.

---

## 18. Common errors and how to fix them

Find your message below. For any error, first read the **very first red line** – it usually contains the real cause.

### E1. `'node' / 'npm' is not recognized as the name of a cmdlet…`
**Cause:** Node.js is not installed, or this terminal was opened before installing it.
1. Install Node.js (Section 2).
2. **Close** PowerShell/VS Code completely and open it again.
3. Run `node -v`. If still not found, restart Windows (the PATH setting is applied at login).

### E2. `npm.ps1 cannot be loaded because running scripts is disabled on this system`
**Cause:** PowerShell's safety setting blocks npm's script.
1. Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`
2. Answer `Y`, then close and reopen the terminal and retry.

### E3. `Failed to start server: MONGODB_URI is empty…`
**Cause:** the backend cannot find your connection string.
1. Check that the file is `server\.env` (not `.env.txt`, not `.env.example`).
2. Check the line is `MONGODB_URI=mongodb+srv://...` with nothing missing.
3. Save the file and restart the backend (**Ctrl + C**, then `npm run dev`).

### E4. `Failed to start server: JWT_SECRET is missing or too short…`
Add a `JWT_SECRET=` line with the long random text from Section 8.2 (at least 16 characters). Save and restart.

### E5. `MongoServerError: bad auth : Authentication failed` (or just `Authentication failed`)
**Cause:** wrong database username or password in `MONGODB_URI`.
1. Atlas → **Database Access** → find your user → **Edit** → **Edit Password** → set a simple letters-and-numbers password → **Update User**.
2. Put the new password into `MONGODB_URI` (no `<` `>`).
3. Make sure the username in the string matches exactly.
4. Restart the backend.

### E6. `Could not connect to any servers in your MongoDB Atlas cluster… IP that isn't whitelisted`, or it hangs then `ETIMEDOUT` / `Server selection timed out`
**Cause:** Atlas is not allowing your computer's IP address, or your network blocks MongoDB.
1. Atlas → **Network Access** → **Add IP Address** → **Add Current IP Address** → **Confirm**. Wait one minute.
2. Retry. If it still fails, you may be on a college, office or VPN network that blocks port 27017. Try a **mobile hotspot** or disconnect from the VPN.

### E7. `querySrv ECONNREFUSED` or `querySrv ENOTFOUND _mongodb._tcp.cluster0...`
**Cause:** a typo in the cluster address, or your network/DNS cannot look up the `+srv` address.
1. Copy the connection string from Atlas again (do not retype it).
2. Try another network (hotspot), or set DNS to 8.8.8.8: Settings → Network & Internet → your connection → DNS server assignment → Manual → IPv4 → Preferred DNS `8.8.8.8`.

### E8. `Error: listen EADDRINUSE: address already in use :::5000`
**Cause:** another program (often an old backend window) already uses port 5000.
1. Find it: `netstat -ano | findstr :5000` – note the number at the end of the line (the PID).
2. Stop it: `taskkill /PID <that number> /F`
3. Start the backend again. *(Alternative: set `PORT=5001` in `server\.env` and `VITE_API_URL=http://localhost:5001/api` in `client\.env`, then restart both.)*

### E9. Login fails with a CORS error in the browser (F12 → Console shows "blocked by CORS policy")
**Cause:** the website's address does not match `CLIENT_URL`. Commonly Vite moved to `http://localhost:5174` because 5173 was busy.
1. Look at the address bar and the Vite terminal output.
2. Close any older frontend terminals so Vite can use 5173; **or** set `CLIENT_URL=http://localhost:5173,http://localhost:5174` in `server\.env`.
3. Restart the backend.

### E10. The website shows "Cannot reach the server" or a loading spinner forever
**Cause:** the backend is not running, or the frontend points to the wrong address.
1. Open http://localhost:5000/api/health. If that does not load, start the backend (Section 10).
2. Check `client\.env` says `VITE_API_URL=http://localhost:5000/api`.
3. If you changed `client\.env`, stop and restart the frontend (**Ctrl + C**, `npm run dev`).

### E11. Page is completely blank
1. Press **F12** → **Console** tab. Read the red error.
2. Most often it is a stale install: stop the frontend, run `npm run install-all` from the `PulseOps` folder, then start it again.

### E12. "Invalid email or password" for the admin
**Cause:** the seed script was not run, or the admin was created earlier with a different password (the seed never overwrites an existing admin).
1. Double-check `ADMIN_EMAIL`/`ADMIN_PASSWORD` in `server\.env`.
2. To start fresh: Atlas → **Browse Collections** → `pulseops` → `users` → click the trash icon on the admin document → confirm.
3. Run `npm run seed` again in the `server` folder.

### E13. `Seed failed: Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in server/.env first`
Add both lines to `server\.env` (password at least 8 characters), save, and run `npm run seed` again.

### E14. Tests: download problems or `Exceeded timeout` on the first `npm test`
**Cause:** the first run must download a temporary MongoDB; a firewall, antivirus or slow connection can stop it.
1. Allow `mongod.exe` if Windows Firewall asks.
2. Make sure you are online (not behind a proxy that blocks downloads), wait for the download, then run `npm test` again.

### E15. `npm ERR! ERESOLVE` or other install errors
1. Check `node -v` is 18 or higher.
2. Delete the `node_modules` folders (`client\node_modules`, `server\node_modules`, and the root one) and run `npm run install-all` again.
3. As a last resort inside the failing folder: `npm install --legacy-peer-deps`.

### E16. Alert API returns `401 Invalid API key`
You copied the key incorrectly, or someone replaced/revoked it. On the Services page click the key icon → **Replace key** → copy the new key (it is shown once). Keys always start with `pulse_`.

### E17. `nodemon` is not recognized
The server's dependencies are not installed. Run `npm run install-all` from the `PulseOps` folder, then retry.

### E18. Git errors (`fatal: not a git repository`, `remote origin already exists`, push rejected) – see Section 21.

---

## 19. Build the production frontend

The development server (`npm run dev`) is for working on the code. For deployment, Vite creates small, optimised files in a `dist` folder.

```powershell
PS C:\Projects\PulseOps> cd client
PS C:\Projects\PulseOps\client> npm run build
```

Expected output (file names include random letters and change each build):

```
> pulseops-client@1.0.0 build
> vite build

vite v5.4.x building for production...
✓ 2209 modules transformed.
dist/index.html                       0.76 kB │ gzip:   0.41 kB
dist/assets/index-xxxxxxxx.css       20.94 kB │ gzip:   4.50 kB
dist/assets/index-xxxxxxxx.js       ...
✓ built in 10s
```

To look at the built version locally:

```powershell
PS C:\Projects\PulseOps\client> npm run preview
```

```
  ➜  Local:   http://localhost:4173/
```

Open http://localhost:4173. **Note:** the backend only accepts requests from addresses listed in `CLIENT_URL`, so for this preview add `,http://localhost:4173` to `CLIENT_URL` in `server\.env` and restart the backend. (Remove it afterwards if you like.) Stop the preview with **Ctrl + C**. The `dist` folder is ignored by Git; hosting services build it themselves.

---

## 20. Deploy the application

The full step-by-step guide is in **`docs/DEPLOYMENT.md`**. Summary:

1. **Database:** use the same Atlas cluster (or create a second one for production). In **Network Access** allow `0.0.0.0/0` because Render's IP addresses change. This is only safe with a strong database password.
2. **Backend on Render** (https://render.com): New → **Web Service** → connect your GitHub repo → **Root Directory** `server` → Build Command `npm install` → Start Command `npm start` → add environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `ADMIN_*`).
3. **Frontend on Vercel** (https://vercel.com): New Project → import the same repo → **Root Directory** `client` → Framework **Vite** → add `VITE_API_URL`.
4. Put the Vercel address into `CLIENT_URL` on Render and redeploy.
5. Create the production admin by running `npm run seed` on your own computer with `MONGODB_URI` pointing to the production database.
6. Verify with the checklist at the end of `docs/DEPLOYMENT.md`.

Read the cookie section in that guide: because Vercel and Render are different websites, some browsers block the login cookie unless you use the recommended proxy setting.

---

## 21. Push the project to GitHub

**21.1 Install Git** from **https://git-scm.com/download/win** (keep the default options). Close and reopen the terminal, then check:

```powershell
PS> git --version
```

```
git version 2.4x.x.windows.x
```

**21.2 Tell Git who you are** (once per computer):

```powershell
PS> git config --global user.name "Your Name"
PS> git config --global user.email "you@example.com"
```

**21.3 Create an empty repository on GitHub**
1. Sign in at **https://github.com** → click **+** (top right) → **New repository**.
2. Name: `PulseOps`. Visibility: Public or Private.
3. **Do not** tick "Add a README", ".gitignore" or "license" (the project already has them).
4. **Create repository**. Keep the page open; you need the URL it shows, like `https://github.com/YOUR-USERNAME/PulseOps.git`.

**21.4 Prepare and commit.** In a terminal in the `PulseOps` folder:

```powershell
PS C:\Projects\PulseOps> git init
PS C:\Projects\PulseOps> git add .
PS C:\Projects\PulseOps> git status
```

**Before committing, check the list from `git status`:**
- ✅ You should see files like `README.md`, `client/src/...`, `server/...`, `docs/...`, `server/.env.example`, `client/.env.example`.
- ❌ You must **NOT** see `server/.env`, `client/.env`, or anything inside `node_modules`. If you do, **stop** and check that the `.gitignore` file exists in the `PulseOps` folder.

Then:

```powershell
PS C:\Projects\PulseOps> git commit -m "PulseOps: initial version"
PS C:\Projects\PulseOps> git branch -M main
PS C:\Projects\PulseOps> git remote add origin https://github.com/YOUR-USERNAME/PulseOps.git
PS C:\Projects\PulseOps> git push -u origin main
```

A browser window or a Windows sign-in prompt may open to log in to GitHub – sign in and authorise. (If asked for a password in the terminal, GitHub no longer accepts account passwords; use the browser sign-in, or create a **Personal Access Token** at GitHub → Settings → Developer settings → Personal access tokens, and paste that as the password.)

Expected end of output:

```
Writing objects: 100% (xxx/xxx), xx.xx KiB | ...
To https://github.com/YOUR-USERNAME/PulseOps.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.
```

Refresh the GitHub page – your code is there.

**21.5 Verify nothing secret was uploaded.** On GitHub, open `server/` and confirm there is `.env.example` but **no** `.env`. If a real `.env` was ever committed:
1. Treat every secret in it as leaked: in Atlas change the database user's password, generate a new `JWT_SECRET`, and change the admin password.
2. Then remove the file from Git: `git rm --cached server/.env` → `git commit -m "Remove env file"` → `git push`. (Deleting it is not enough on its own; the old version stays in the history, which is why changing the secrets matters.)

**Later changes:**

```powershell
PS> git add .
PS> git commit -m "Describe what you changed"
PS> git push
```

**Git errors**
- `fatal: not a git repository` → you are not in the `PulseOps` folder, or you skipped `git init`.
- `remote origin already exists` → run `git remote set-url origin https://github.com/YOUR-USERNAME/PulseOps.git`.
- `rejected … fetch first` → GitHub has files you do not (usually because you ticked "Add a README"). Run `git pull origin main --allow-unrelated-histories`, resolve any message, then `git push`.
- `Authentication failed` → sign in again via the browser prompt, or use a Personal Access Token as described above.

---

## 22. Final verification checklist

Tick every line before you call the project finished.

**Setup**
- [ ] `node -v` shows v18 or higher.
- [ ] `server\.env` and `client\.env` exist (named exactly like that) and contain your values.
- [ ] `npm run install-all` finished without red `npm ERR!` lines.

**Running**
- [ ] Backend terminal shows `MongoDB connected` and `PulseOps API running on http://localhost:5000`.
- [ ] http://localhost:5000/api/health shows `"database":"connected"`.
- [ ] Frontend terminal shows `Local: http://localhost:5173/`.
- [ ] `npm run seed` created the admin; you can log in with it.

**Features**
- [ ] Registered a developer account; the stored password in Atlas is a hash.
- [ ] Created a service, created its alert key, and sent an alert that created an incident.
- [ ] Sent the same error with a different number → `deduplicated=True`, count increased, still one incident.
- [ ] Assigned, changed severity, added a note, resolved; the timeline lists every step with who and when.
- [ ] Dashboard numbers and charts match the data; Analytics opens for admin.
- [ ] Developer account cannot see Users/Analytics or manage services.
- [ ] Public status page loads while logged out and shows no incident details.
- [ ] Logout works, and protected pages redirect to login.

**Quality**
- [ ] `npm test` in `server`: 71 tests passed.
- [ ] `npm test` in `client`: 51 tests passed.
- [ ] Postman collection: every request green.
- [ ] `npm run build` in `client` finished with `✓ built`.
- [ ] Page works at phone width (F12 → device toolbar).

**Delivery**
- [ ] Screenshots saved in `screenshots/` with the names listed in `screenshots/README.md` and contain no secrets.
- [ ] `docs/ai-usage.md` completed truthfully.
- [ ] `git status` shows no `.env` files; code pushed to GitHub; `.env` not visible on GitHub.
- [ ] (If deployed) the deployment checklist in `docs/DEPLOYMENT.md` passed.

---

## 23. Interview preparation

Read **`docs/INTERVIEW_QUESTIONS.md`**. It contains questions and answers about the architecture, database, APIs, authentication, duplicate detection, testing and the decisions made in this project, written so you can explain them in your own words. Run the app while you read: being able to show each answer in the running project is what makes it convincing.
