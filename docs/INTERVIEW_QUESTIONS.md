# PulseOps – Technical Interview Questions and Answers

Answers describe what this project **actually does**. Practise saying them in your own words and showing the matching feature in the running app. If you are asked something not covered here, it is fine to say "I haven't built that; here is how I would approach it."

**A 2-minute explanation to memorise**

> "PulseOps is a MERN incident-management platform. Applications send alerts to a REST endpoint secured by a per-service API key. The backend fingerprints each alert by normalising the message, so repeated errors that differ only by numbers or IDs are grouped into one incident with an occurrence counter, instead of creating hundreds of incidents. Admins and developers then assign, investigate and resolve incidents, and every change goes into a timeline. Service health is derived from open incidents, and a public status page shows only that health. It uses JWT in an HTTP-only cookie, role-based authorization enforced on the server, Mongoose models with indexes, and it has 71 backend tests, 51 frontend tests and a Postman suite."

---

## A. The project

**1. What problem does PulseOps solve?**
When something fails in production, the same error can fire many times a minute. Teams get flooded with duplicate notifications, lose track of ownership, and keep no record of what they tried. PulseOps groups duplicates into one incident, gives it an owner and a timeline, and shows service health on a public page.

**2. Is it real monitoring?**
No, and I say so openly. It is an incident-management and monitoring *simulation*. It does not probe servers. External applications push alerts to it, and service health is calculated from the incidents those alerts create. Adding real HTTP health checks that raise alerts themselves would be a natural next feature.

**3. Who uses it and what can each role do?**
*Admins* manage users and services, assign incidents, change severity and status, and see analytics. *Developers* view everything, create incidents, and work on incidents assigned to them (investigate, resolve, add notes, edit details) but cannot change severity, reassign, reopen resolved incidents, or manage services and users.

## B. Architecture

**4. Explain the architecture.**
React single-page app → REST API in Express → MongoDB through Mongoose. In the backend each request flows through: route → validator → controller → service → model. Routes map URLs, validators check input, controllers deal with HTTP, services contain the business rules (alert ingestion, incident updates, health calculation), and models define data and indexes.

**5. Why separate `app.js` from `server.js`?**
`app.js` builds the Express app and exports it; `server.js` connects to the database and starts listening. Tests import `app.js` with Supertest, so they can call the API without opening a port.

**6. Why is there a services layer?**
So business rules live in one place regardless of who triggers them. For example, service health is recalculated after incident creation, update, deletion and alert ingestion. Controllers just call the service; routes and controllers stay thin and easy to read.

**7. How are errors handled?**
Controllers are wrapped in an `asyncHandler` so any thrown error reaches one central error middleware. Known cases are converted to the right status code: invalid ObjectId (CastError) → 400, Mongoose validation → 400, duplicate key → 409, JWT errors → 401, malformed JSON → 400. Unexpected errors return 500 with a generic message in production and no stack trace.

**8. How does the frontend talk to the backend?**
Through one Axios instance (`withCredentials: true` so the cookie is sent) and a small `resources.js` module, so pages never build URLs by hand. An interceptor listens for 401s and tells the AuthContext to log the user out if the session expires.

## C. Database

**9. Why MongoDB?**
The data is document-shaped (incidents with references to services and users), schemas evolve while building, and the required stack is MERN. I still use Mongoose schemas for validation, defaults and indexes, so it is not schema-less in practice.

**10. Describe the collections and relationships.**
Five collections: users, services, incidents, timelines, alerts. A service has an owner (user). An incident references a service, an assignee, and a creator (null for alert-created incidents). Alerts reference their service and the incident they created or joined. Timeline entries reference an incident and the user who acted (null for system/alert).

**11. Why are timeline entries a separate collection instead of an array in the incident?**
An incident that keeps receiving alerts would have an unbounded array, and MongoDB documents are limited to 16 MB. Separate documents stay small, can be paginated, and are append-only.

**12. Which indexes did you add and why?**
Incidents: (status, severity) for dashboard counts and filters, (serviceId, status) for health calculation, (assignedTo, status) for "assigned to me", (fingerprint, serviceId, status) for the duplicate lookup, and createdAt descending for the default sort. Services: unique (name, environment). Users: unique email. Timeline: (incidentId, createdAt). Alerts: (serviceId, receivedAt) and incidentId.

**13. How do you stop passwords being exposed?**
Passwords are hashed with bcrypt (cost 12) in a pre-save hook, the `password` field has `select: false` so queries never return it, and the `toJSON` transform removes it again as a second safeguard. A test checks it never appears in responses.

**14. Why soft-delete (deactivate) users?**
Deleting a user would leave incidents, timeline entries and services pointing at nothing. Deactivation keeps history intact while blocking access: the auth middleware loads the user on every request and rejects inactive ones.

**15. How is pagination done?**
`skip` and `limit` from `?page` and `?limit`, with the limit capped at 100, plus a total count so the UI can show "Showing 11–20 of 42". For very large collections I would switch to cursor-based pagination because `skip` gets slower with big offsets.

## D. APIs

**16. How did you design the API?**
Resource-based REST URLs, correct HTTP verbs, JSON in and out, a consistent envelope (`success`, `data`, `message`, `pagination`, `details`), and proper status codes: 200/201 success, 400 validation, 401 not logged in, 403 not allowed, 404 missing, 409 conflict, 429 rate limited. Documented with real examples in `docs/api.md`.

**17. What is the difference between 401 and 403?**
401 = the server does not know who you are (no/invalid login or key). 403 = it knows who you are but you are not allowed to do that (a developer calling an admin endpoint).

**18. How do you validate input?**
express-validator rule sets per route (types, lengths, enums, `isMongoId`) followed by a `validate` middleware that returns 400 with field-level details. The frontend validates too for fast feedback, but the server never trusts it. Models validate again as the last line of defence.

**19. How do you prevent NoSQL injection?**
Three layers: a middleware strips any key starting with `$` or containing `.` from body, query and params; validators insist values are strings (so `{"$gt": ""}` fails), and search text is regex-escaped before use. A test sends an operator object to login and expects 400.

**20. Why does `PATCH` for incidents have so many permission rules?**
The same endpoint is used by admins and assigned developers. The service layer checks who is calling and which fields they send: developers can only touch title, description and move status to investigating/resolved on their own incidents; severity, assignment and reopening are admin-only. Every actual change creates a timeline entry.

## E. Authentication and security

**21. How does login work?**
`POST /auth/login` finds the user, compares the password with bcrypt, and sets a JWT (7 days) in an **HTTP-only cookie**. On each protected request the middleware verifies the token, loads the user from the database and checks `isActive`. On page load the React app calls `/auth/me` to restore the session.

**22. Why a cookie and not localStorage?**
JavaScript cannot read an HTTP-only cookie, so an XSS bug cannot steal the token. localStorage tokens can be read by any injected script. The trade-off is CSRF, which is reduced by `SameSite` cookies, a strict CORS allow-list, and JSON-only APIs; a larger production system would add CSRF tokens.

**23. Explain the cookie settings.**
`httpOnly: true` always. Locally `sameSite: 'lax'`, `secure: false`. In production `sameSite: 'none'` and `secure: true` (HTTPS only), because the frontend and API are on different sites. Because third-party cookies are blocked in some browsers, the deployment guide recommends proxying `/api` through Vercel so the cookie is first-party.

**24. How is authorization enforced?**
On the server. `protect` authenticates, `authorize('admin')` checks role on admin-only routes, and finer rules (assignee-only updates, notes permissions) are in the service layer. The frontend hides buttons by role for usability only; the tests call the API directly to prove the server refuses.

**25. What else did you do for security?**
Helmet headers, CORS restricted to `CLIENT_URL` with credentials, a 100 KB body limit, rate limiting (login/register and alert ingestion), generic login errors that do not reveal whether an email exists, public registration can only create developers, secrets only in environment variables, production errors without stack traces, and `.env` excluded from Git.

**26. Weaknesses in your security?**
Logging out deletes the cookie but does not invalidate the token itself, which stays valid until it expires (7 days) – deactivating the user does stop it immediately. There is no password reset, email verification or CSRF token, and rate limits are per IP. I would add refresh tokens with revocation next.

## F. Alerts and duplicate detection

**27. How are alerts authenticated?**
Each service has its own API key (`pulse_` + 48 hex characters, 192 bits of randomness). Only its SHA-256 hash is stored, and the plain key is shown once at creation, like GitHub tokens. The key identifies the service, so an alert cannot be filed against another service. Keys can be replaced or revoked, and ingestion is rate limited.

**28. Why SHA-256 for API keys but bcrypt for passwords?**
Passwords are low-entropy and need a slow hash to resist guessing. API keys are long random values, so guessing is impossible and a fast hash is fine; it also lets the server look the key up directly by its hash with an index, instead of testing it against every service.

**29. How does duplicate detection work?**
1. Normalise the message: lowercase, replace UUIDs, timestamps, IPs, hex and numbers with placeholders, collapse whitespace.
2. Fingerprint = SHA-256 of `serviceId + normalised message`.
3. Look for an unresolved incident on that service with that fingerprint whose `lastOccurrence` is inside the time window (`DEDUPE_WINDOW_MINUTES`, default 30).
4. If found: increment `occurrenceCount`, update `lastOccurrence`, store the alert, add a timeline entry. If not: create a new incident.

So "Timeout after 3021ms" and "Timeout after 98ms" share one incident.

**30. Why `findOneAndUpdate` with `$inc`?**
The "find and increment" happens as a single atomic database operation. If six alerts arrive at the same moment, each increments the stored value, so the final count is exactly 6. A read-then-write approach would lose updates. A test fires six alerts at once and checks the count.

**31. What is the known weakness of that approach?**
If two *brand-new* identical alerts arrive within milliseconds, both find nothing to join and each creates an incident. After that, alerts are counted correctly. A full fix needs a database-level uniqueness guarantee for "one active incident per fingerprint". I documented it as a known limitation.

**32. How is severity decided?**
Keyword rules over the message (for example "fatal", "out of memory" → critical; "exception", "failed", HTTP 5xx → high; "timeout", "slow" → medium). The sender's severity is respected but never lowered below the message evidence. Repeated problems escalate: 10 occurrences → at least high, 25 → critical, with a "System" timeline entry. It is a heuristic, not machine learning.

**33. How is service health calculated?**
From unresolved incidents, recalculated whenever an incident is created, changed, deleted or an alert arrives: any critical → `down`; any high or medium → `degraded`; otherwise `operational`. Users cannot set it manually, so it cannot disagree with the incidents.

**34. What does the public status page expose?**
Only name, environment and health, plus an overall banner and availability percentage. No ids, owners, descriptions or incident text. A test checks that an incident's private details never appear in the response.

## G. Frontend

**35. How is the frontend organised?**
Pages (one per screen), reusable UI components (buttons, fields, modals, badges, pagination), layouts, contexts (auth, toasts), a `services` folder for API calls, and `utils` for validation and helpers. Pages are lazy-loaded with `React.lazy` so the first load is smaller.

**36. How do protected routes work?**
`ProtectedRoute` waits for the session check (`/auth/me`), redirects to `/login` if there is no user (remembering where you wanted to go), and redirects non-admins away from admin pages. The backend independently rejects the same requests.

**37. How do search and filters work without hammering the server?**
Search text is debounced (400 ms). Filters and page number are state; one effect reloads data when they change, and changing a filter resets to page 1. Results come from the server (search, filter, pagination), not filtered in the browser.

**38. How do you handle loading, empty and error states?**
Every data page has a loading indicator, an empty state with a helpful action (different text when filters are active), and an error banner with a "Try again" button. API error messages (including validation details) are turned into readable sentences by one helper.

## H. Testing

**39. What is your testing strategy?**
Four layers: 71 backend tests (Jest + Supertest against an in-memory MongoDB), 51 frontend tests (Vitest + React Testing Library with a fake API), a 61-request Postman collection run against the real server, and a manual checklist for visuals and responsive layout.

**40. Why an in-memory MongoDB for tests?**
Tests run against a real database engine, so queries, indexes and atomic operations are genuinely exercised, but isolated, fast and never touch real data. Each test starts from an empty database.

**41. What do the frontend tests prove, and what do they not?**
They prove each screen behaves correctly given certain API responses (validation, redirects, filters, errors). They do not prove the real API works (Postman and backend tests cover that) or that it looks right (manual checks).

**42. Name something you tested that is easy to miss.**
Concurrent alerts being counted exactly, developers being blocked from admin actions on the server even though the UI hides them, deactivated users being rejected on their next request, and the status page not leaking private data.

**43. What did tests not cover?**
No browser end-to-end tests, no load tests, no coverage report. The backend tests were first verified on a different MongoDB/Mongoose version than the final project, so I re-run them on my own machine.

## I. Deployment

**44. How is it deployed?**
Atlas for the database, Render for the Express API (root directory `server`, `npm start`), Vercel for the Vite build (root directory `client`). Configuration is all environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `VITE_API_URL`. A `vercel.json` rewrite makes client-side routes work on refresh.

**45. Why `NODE_ENV=production` matters here?**
It switches cookies to `secure`/`sameSite=none`, hides stack traces in error responses, and disables the demo-data seeding.

## J. Honest and "tough" questions

**46. How did you use AI, and how did you check its work?**
(Answer truthfully, using `docs/ai-usage.md`.) For example: the code was generated with an AI assistant in phases; after each phase it was built and tested; I read the code, ran the app, wrote down bugs found, and can explain each module. The test suites and Postman collection were my evidence that it behaves as claimed, and I did not claim results I had not seen.

**47. What would you improve first?**
Token revocation (refresh tokens), a database-level guarantee for one active incident per fingerprint, notifications on critical incidents, CSRF protection, uptime history on the status page, and a CI pipeline running all tests on every push.

**48. How would it scale?**
The API is stateless (JWT), so it scales horizontally behind a load balancer. The database needs the existing indexes plus cursor pagination; the alert endpoint could put writes on a queue; analytics could use pre-aggregated counters; rate limiting would move to a shared store like Redis.

**49. What was the hardest bug or design problem?**
(Use your own experience.) A real example from this project: deciding how to count duplicates correctly under concurrency, which led to the atomic `findOneAndUpdate`; and test timing issues with lazily-loaded pages, solved by waiting for the actual element instead of assuming speed.

**50. Show me one thing end-to-end.**
Create a service → create its alert key → send an alert with PowerShell → show the new incident and the degraded service → send the same error with a different number → show `occurrenceCount: 2`, one incident, and the timeline entry → resolve it → show the service return to operational and the status page change.
