# PulseOps – Manual Testing Checklist

Use this after setting up the project (see the Running Guide). Tick each box as you go.
Tip: use **two browser profiles** (or one normal window + one private window) so you can be an admin and a developer at the same time.

**Before you start:** backend running on http://localhost:5000, frontend on http://localhost:5173, and you ran `npm run seed:demo` inside `server` so there is sample data. The seed prints a demo developer password once – note it down.

---

## 1. Startup
- [ ] http://localhost:5000/api/health shows `"status":"ok"` and `"database":"connected"`.
- [ ] http://localhost:5173 opens the login page (no red errors in the browser console).

## 2. Registration
- [ ] Submit the empty form → messages appear under Name, Email and Password; nothing is sent.
- [ ] Enter a bad email (`abc`) → "Enter a valid email address".
- [ ] Enter a password like `abc` → "Password must be at least 8 characters".
- [ ] Enter two different passwords → "Passwords do not match".
- [ ] Register with valid details → green message, redirected to Login.
- [ ] Register again with the same email → "Email is already registered".
- [ ] In MongoDB Atlas → Browse Collections → `users`: the new user exists, `role` is `developer`, and the `password` field is a long hash starting with `$2` (never your real password).

## 3. Login and logout
- [ ] Wrong password → "Invalid email or password".
- [ ] Correct admin login → dashboard opens, top bar shows your name and an **Admin** badge.
- [ ] Refresh the page (F5) → you stay logged in.
- [ ] Click **Logout** → back to the login page; pressing the browser Back button does not show the dashboard.
- [ ] While logged out, type `http://localhost:5173/incidents` → you are sent to the login page; after logging in you land on Incidents.

## 4. Roles (use the developer account)
- [ ] The sidebar has **no** Users and **no** Analytics links.
- [ ] Typing `/users` or `/analytics` in the address bar sends you back to the dashboard.
- [ ] Services page: no "Add service" button, no edit/delete/key icons.
- [ ] Open an incident that is **not** assigned to you → text says only an admin or the assignee can change it; no "Add note" box.

## 5. Services (admin)
- [ ] Add service with the form empty → validation messages.
- [ ] Add a valid service (name, environment, owner) → appears in the list as **Operational**.
- [ ] Add the same name + environment again → error about a duplicate.
- [ ] Edit the service description → saved.
- [ ] Search by part of the name; filter by environment; filter by health.
- [ ] Delete a service that has an unresolved incident → refused with a clear message.
- [ ] Delete a service with no unresolved incidents → confirmation dialog, then it disappears.

## 6. Incidents
- [ ] New incident with empty form → validation messages.
- [ ] Create an incident (service, severity High) → its page opens; the service becomes **Degraded** on the Services page.
- [ ] Create a **Critical** incident on another service → that service becomes **Down**.
- [ ] As admin: change severity, status and assignee → "Incident updated"; the **Timeline** shows one entry for each change with your name and a time.
- [ ] Edit title/description → "Details updated" appears in the timeline.
- [ ] Resolve the incident → "Resolved" date is filled; the service goes back to **Operational** (if nothing else is open).
- [ ] Admin reopens it (status Open) → timeline shows "Incident reopened"; Resolved date clears.
- [ ] As the assigned developer: **Start investigating** and **Mark as resolved** work; there is no severity or assignee control; after resolving, you cannot reopen.
- [ ] Add an investigation note (admin, assignee, or the person who reported it) → appears at the top of the timeline. Empty note → "Write a note before saving".
- [ ] Admin deletes an incident → confirmation, then it is gone.

## 7. Search, filters and pagination (Incidents page)
- [ ] Type part of a title → list narrows after a short pause.
- [ ] Status filter, Severity filter, Service filter each work; combine two filters.
- [ ] "Assigned to me" shows only your incidents.
- [ ] Search for nonsense → "No incidents match these filters"; **Clear** restores the list.
- [ ] With more than 10 incidents: Next/Previous page buttons work and the "Showing x–y of z" text is correct.

## 8. Alert ingestion
1. Services page → click the **key icon** on a service → **Create key** → copy the key (shown once).
2. Send an alert from PowerShell (replace the key):
```powershell
$key = "pulse_PASTE_YOUR_KEY_HERE"
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/alerts/ingest" `
  -Headers @{ "x-api-key" = $key } -ContentType "application/json" `
  -Body '{"message":"Timeout after 3021ms calling user-db","severity":"medium","source":"manual-test"}'
```
- [ ] The response shows `deduplicated : False` and an `incidentId`.
- [ ] A new incident appears in Incidents (reported by "an automated alert"), and a row appears on the **Alerts** page.
- [ ] Wrong key (change a character) → error 401.
- [ ] Missing `message` → error 400.
- [ ] Revoke the key in the modal → the same command now fails with 401.

## 9. Duplicate detection
- [ ] Send the same alert again but change the number: `"Timeout after 98ms calling user-db"` → `deduplicated : True`, `occurrenceCount : 2`, **same** `incidentId`.
- [ ] Incidents list still shows **one** incident; its page says "Times seen: 2" and the Last seen time moved.
- [ ] Timeline shows "Repeated alert from manual-test (occurrence #2)".
- [ ] Send a **different** message → a second incident is created.
- [ ] Send the same message for a **different service's** key → a separate incident (no cross-service grouping).
- [ ] Resolve the incident, then send the alert again → a **new** incident is created.
- [ ] (Optional) Send the same alert 10 times → severity rises to **High** automatically; timeline shows a "System" entry.

## 10. Dashboard and analytics
- [ ] Dashboard numbers match what you see on the Incidents and Services pages (count them).
- [ ] Charts update after you create/resolve incidents and refresh.
- [ ] Service health list shows the same statuses as the Services page.
- [ ] Admin only: **Analytics** shows the daily chart, mean time to resolve, duplicates grouped, and top services; switching 7/14/30 days works.

## 11. Public status page
- [ ] Open `http://localhost:5173/status` in a private window (not logged in) → it loads.
- [ ] It lists services with Operational / Degraded / Down, grouped by environment.
- [ ] It shows no incident titles, descriptions, owners or user names.
- [ ] Make a service Down (critical incident) → within ~30 seconds the banner changes to "Some services are down".

## 12. Users (admin)
- [ ] Users page lists everyone; search and role/account filters work.
- [ ] Change a developer to Admin and back.
- [ ] You cannot change your own role or deactivate yourself (control is disabled / hidden).
- [ ] Deactivate a user → they are logged out on their next click and cannot log in ("account has been deactivated"); Reactivate restores access.

## 13. Settings
- [ ] Change your name → top bar updates.
- [ ] Change password with a wrong current password → error; with the right one → success; log out and log in with the new password.

## 14. Responsive design
Press F12 → toggle device toolbar (Ctrl+Shift+M).
- [ ] Phone width (390px): the sidebar becomes a menu button; tables scroll sideways inside their card, the page itself does not scroll sideways.
- [ ] Tablet width (820px) and desktop look tidy; forms are readable; buttons are tappable.

## 15. Error handling
- [ ] Stop the backend, then reload a page → a friendly "Cannot reach the server" message with a **Try again** button (not a blank page).
- [ ] Start the backend, press **Try again** → data loads.
- [ ] Open `http://localhost:5173/nonsense` → 404 page with a way back.
- [ ] Open an incident URL with a made-up id (`/incidents/123`) → "Invalid id" style error message, no crash.

## 16. Security spot-checks
- [ ] Browser DevTools → Application → Cookies: the `token` cookie is **HttpOnly** (JavaScript cannot read it) and nothing sensitive is in Local Storage.
- [ ] `http://localhost:5000/api/users` typed in the browser while logged out → `Authentication required`.
- [ ] Network tab: no response ever contains a `password` field.
