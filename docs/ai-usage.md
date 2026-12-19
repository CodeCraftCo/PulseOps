# AI Usage Record

**Purpose:** an honest record of how AI tools were used on this project. Fill in the tables with what you *actually* did. Leave a section blank or delete it if it does not apply. Never add entries for work that did not happen, including Code0 usage.

---

## 1. Tools used

| Tool | Used for | Your first use (date) | Notes |
|---|---|---|---|
| Claude (Anthropic) | Planning, writing the initial code, tests, Postman collection and documentation across six phases | _fill in_ | Chat-based; produced files delivered as zip archives |
| Code0 (VS Code extension) | _fill in, or write "not used"_ | _fill in_ | _fill in_ |
| Other (e.g. Copilot, ChatGPT) | _fill in, or delete_ | | |

## 2. How the initial codebase was produced (factual)

The project was built in six phases with Claude:

1. Project setup, Express server, MongoDB connection code, Vite client
2. Models, authentication, users, services and incidents APIs, validators, seed script
3. React frontend (pages, layout, auth context, protected routes, dashboard)
4. Alert ingestion, duplicate detection, timeline and notes, analytics, public status page
5. Frontend tests, Postman collection, manual checklist, known limitations
6. README, API docs, deployment guide, running guide, interview questions

## 3. Verification log (what was actually run during the build)

| Phase | What was run | Result |
|---|---|---|
| 1 | `npm install`, backend health test, client build, server start with no DB string | 2 tests passed; build succeeded; clear error message shown |
| 2 | Backend test suite; seed script and live API against a real MongoDB process | 36 of 36 tests passed; seed idempotent; login cookie and 401 verified |
| 3 | Backend suite; client build; the React app rendered in a simulated browser against the live backend | 39 of 39 backend tests; 4 UI scenarios passed (admin and developer journeys, 404) |
| 4 | Backend suite; UI scenarios for alerts, timeline, notes, analytics, API-key creation and status page, 3 consecutive runs on fresh databases | 71 of 71 backend tests; 6 of 6 UI scenarios each run |
| 5 | Frontend test suite; Postman collection run with Newman against the live backend | 51 of 51 frontend tests; 61 requests, 88 assertions, 0 failures |
| 6 | Re-ran both suites after CORS/proxy configuration changes; captured real API responses for `docs/api.md` | 71 of 71 and 51 of 51 passed |

**Important limits of this verification** (also in `docs/known-limitations.md`):
- The build environment could only run MongoDB 4.0, so backend tests and the Postman run were executed on a temporary copy that used Mongoose 7. The delivered project uses Mongoose 8, which needs MongoDB 4.2 or newer (Atlas always qualifies). **Run `npm test` yourself and record the result below.**
- The interface was exercised in a simulated browser (jsdom), not viewed by a person in Chrome or Edge.
- Nothing was deployed to real Render/Vercel accounts by the assistant.

**Your own runs** (fill in):

| Date | Command | Result | Notes |
|---|---|---|---|
| | `npm test` in `server` | | |
| | `npm test` in `client` | | |
| | Postman collection | | |
| | Manual checklist | | |

## 4. Bugs and problems found along the way

Examples that really occurred during the build (add your own):

| What went wrong | How it was found | Fix |
|---|---|---|
| A validator export was accidentally removed while adding the notes feature | The app failed to start (`Route.post() requires a callback`) when loaded | Restored the export; added the test run after every change |
| Test timing: a lazily loaded page was not ready within the default one-second wait | Intermittent failure on the first login in UI tests | Waited for the actual element; raised the wait time in the test setup |
| CORS would have broken with a trailing slash in `CLIENT_URL` | Reviewing deployment settings | Origins are cleaned of trailing slashes; several origins are allowed |
| _your entry_ | | |

## 5. Code0 usage log (complete only if you used it)

| Date | Task you asked it to do | What it produced | What you changed or rejected | Verified how |
|---|---|---|---|---|
| | | | | |

## 6. What you did yourself

List the parts you wrote, changed, configured or debugged yourself (for example: set up Atlas, configured environment variables, deployed to Render/Vercel, fixed a bug, wrote extra tests).

-
-

## 7. Reflection (useful for interviews)

- Which parts of the code can you explain line by line?
- Which parts do you still need to study? (Use `docs/INTERVIEW_QUESTIONS.md`.)
- What would you change if you built it again?
