# Testing PulseOps

There are four layers of testing. Run them in this order.

| Layer | What it checks | Needs MongoDB Atlas? | Command |
|---|---|---|---|
| Backend automated tests | API rules, permissions, database logic, duplicate detection | No (uses a temporary in-memory database) | `cd server` then `npm test` |
| Frontend automated tests | Forms, protected routes, search/filters, loading/error states | No (uses a fake API) | `cd client` then `npm test` |
| Postman collection | The whole running API, end to end, 61 requests | Yes (your real running backend) | see below |
| Manual checklist | Everything a human sees | Yes | `docs/manual-testing-checklist.md` |

Run both automated suites from the project root with `npm test`.

## 1. Backend tests (Jest + Supertest)

```powershell
cd server
npm test
```

- The **first** run downloads a MongoDB program (about 100–200 MB) that the tests use. This takes a minute or two and only happens once. If Windows Firewall asks for permission for `mongod.exe`, choose **Allow**.
- The tests use their own temporary database, so they never touch your Atlas data.
- Success looks like:

```
PASS tests/alerts.test.js
PASS tests/timeline.test.js
...
Test Suites: 10 passed, 10 total
Tests:       71 passed, 71 total
```

What is covered (71 tests): registration (including duplicate email and ignoring a client-supplied role), login (wrong password, cookie flags, deactivated users, NoSQL-injection attempt), protected routes; service create/read/update/delete, invalid and missing ids, deletion blocked by open incidents; incident create/update/resolve/reopen, invalid severity, missing records, developer vs admin permissions, timeline entries, automatic service health; alert ingestion (valid, invalid payload, missing/wrong/revoked key, wrong service), duplicate grouping (number noise ignored, concurrent alerts counted exactly, time window, resolved incident, different service), automatic severity escalation; notes and timeline permissions; public status page exposing no private data; analytics and dashboard figures.

## 2. Frontend tests (Vitest + React Testing Library)

```powershell
cd client
npm test
```

Success looks like:

```
Test Files  6 passed (6)
     Tests  51 passed (51)
```

What is covered: login form validation and server/network errors; registration validation; redirecting logged-out users; blocking developers from admin pages; hiding admin controls; logout; incident creation (validation, success, server error, assignee field for admins only, empty-services state); incident list loading state, debounced search, status/severity/"assigned to me" filters, empty states, pagination, error banner with retry; dashboard error/retry; service delete confirmation and refusal; incident details permissions, timeline and adding notes; the public status page.

`npm run test:watch` re-runs tests whenever you save a file.

## 3. Postman collection (full API check)

1. Start the backend (`npm run dev` from the project root) and run `npm run seed` once in `server` so the admin account exists.
2. Open Postman → **Import** → select both files from the `docs` folder:
   - `PulseOps.postman_collection.json`
   - `PulseOps.postman_environment.json`
3. Choose the **PulseOps Local** environment (top-right). Click the eye icon → set **adminEmail** and **adminPassword** to the values from your `server\.env`. Save.
4. Right-click the collection → **Run collection** → **Run PulseOps API**. Leave the order unchanged – requests depend on each other (for example, the incident created in step 5 is used in step 8).
5. Success: every request is green. In my run: 61 requests, 88 assertions, 0 failures.

Postman keeps the login cookie automatically between requests. The collection logs in as admin, then as a developer to check permissions, then back as admin to clean up.

**Command-line alternative** (no Postman app needed):

```powershell
npx newman run docs/PulseOps.postman_collection.json --env-var adminPassword=YOUR_ADMIN_PASSWORD
```

If a run stops halfway, test data may remain (a service called "Postman API …"). Delete it from the Services page; it does not affect anything else. Re-running creates fresh data.

## 4. Manual checklist

Follow `docs/manual-testing-checklist.md`. It covers what automated tests cannot: how pages look, responsive layout, and real browser behaviour.

## What was and was not verified by the author

- Backend tests: 71/71 passed on a throw-away copy using Mongoose 7 and MongoDB 4.0, because that was the only MongoDB the build environment could run. The project itself uses Mongoose 8. **Your first `npm test` on your own machine is the real confirmation for the Mongoose 8 combination.**
- Frontend tests: 51/51 passed in the project itself, three consecutive runs.
- Postman collection: 61/61 requests, 88/88 assertions passed against a live backend and a real MongoDB 4.0.
- Not done: visual inspection in a real browser, cross-browser testing, load testing, automated end-to-end browser tests, a code-coverage report.
