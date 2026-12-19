# PulseOps – Smart Incident Management & Cloud Monitoring Platform

A full-stack MERN application where development teams receive alerts from their applications, group repeated alerts into a single incident, assign and investigate incidents, track a full activity history, and publish a public status page.

> **Honest scope note:** PulseOps is an incident-management and monitoring **simulation**. It does not probe or monitor real servers. "Monitoring" means external applications send alerts to its REST API, and service health is calculated from the incidents those alerts create.

**Start here if you are new:** [`docs/RUNNING_GUIDE.md`](docs/RUNNING_GUIDE.md) walks through every step on Windows.

---

## 1. Project overview

PulseOps gives a team one place to:
- register the services they run (per environment: development, staging, production),
- receive alerts from those services through a secured REST endpoint,
- have repeated alerts grouped automatically instead of flooding the team with duplicate incidents,
- assign incidents to developers, add investigation notes, and resolve them,
- see every change in an incident timeline (who, what, when),
- view live dashboards and analytics, and
- share a public status page that shows only service health.

## 2. Problem statement

When something breaks in production, the same error can fire hundreds of times in minutes. Teams drown in duplicate notifications, lose track of who is handling what, and have no record of what was tried. Customers have no simple place to check whether a service is down. PulseOps addresses this by deduplicating alerts, giving each incident an owner and a history, and exposing service health publicly.

## 3. Objectives

1. A complete MERN application with a working frontend–backend–database connection.
2. Secure authentication and role-based authorization (admin, developer).
3. RESTful APIs with validation, correct status codes and consistent responses.
4. Persistent storage in MongoDB with references, indexes and pagination.
5. Alert ingestion with duplicate detection and an incident activity timeline.
6. Dashboard analytics calculated from real data.
7. Automated tests, a Postman collection and a manual test checklist.
8. Professional practices: modular code, environment-based configuration, documentation, deployment.

## 4. Features

| Area | What it does |
|---|---|
| Authentication | Register, login, logout, session persistence via an HTTP-only cookie, bcrypt password hashing |
| Roles | **Admin**: everything. **Developer**: view, report incidents, work on incidents assigned to them. Enforced on the server |
| Services | CRUD, per-environment, owner, automatic health (operational / degraded / down) |
| Incidents | Create, search, filter, paginate, assign, change severity/status, resolve, reopen |
| Alert ingestion | `POST /api/alerts/ingest` secured by a per-service API key, rate limited, validated |
| Duplicate detection | Fingerprint of the normalized message; grouped within a configurable time window; atomic counter; automatic severity escalation |
| Timeline & notes | Every change recorded with time and who/what did it; investigation notes |
| Dashboard | Totals, severity and status charts, recent incidents, service health |
| Analytics (admin) | Incidents/alerts per day, mean time to resolve, duplicates grouped, busiest services |
| Public status page | `/status`, no login, shows only name, environment and health |
| Users (admin) | Change roles, deactivate/reactivate accounts |
| Quality | Input validation (client and server), central error handling, loading/empty/error states, responsive layout |

## 5. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Tailwind CSS, Recharts, Context API, lucide-react icons |
| Backend | Node.js, Express 4, JWT (jsonwebtoken), bcryptjs, express-validator, Helmet, CORS, express-rate-limit |
| Database | MongoDB Atlas with Mongoose 8 |
| Testing | Jest + Supertest + mongodb-memory-server (backend), Vitest + React Testing Library (frontend), Postman/Newman (API) |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## 6. Architecture

```mermaid
flowchart LR
    subgraph Browser
      UI[React app<br/>Vite + Tailwind]
    end
    subgraph External
      APP[Your applications<br/>send alerts]
    end
    subgraph Backend[Express API]
      R[Routes] --> V[Validators] --> C[Controllers] --> S[Services<br/>business logic] --> M[Mongoose models]
      MW[Middleware: auth, roles,<br/>rate limit, sanitize, errors]
    end
    DB[(MongoDB Atlas)]
    UI -- "REST + HTTP-only cookie" --> R
    APP -- "x-api-key" --> R
    M --> DB
```

**How an alert becomes an incident**

```mermaid
sequenceDiagram
    participant A as External app
    participant API as POST /api/alerts/ingest
    participant DB as MongoDB
    A->>API: message + x-api-key
    API->>DB: find service by hashed key
    API->>API: classify severity, build fingerprint
    API->>DB: atomic find-and-increment matching open incident in time window
    alt match found
        DB-->>API: incident (occurrenceCount + 1)
        API->>DB: save alert, timeline entry, maybe raise severity
        API-->>A: 200 grouped
    else no match
        API->>DB: create incident, alert, timeline entries
        API-->>A: 201 created
    end
    API->>DB: recalculate service health
```

**Layers (backend):** `routes` map URLs to controllers → `validators` check input → `controllers` handle HTTP → `services` hold business rules (alert ingestion, incident updates, health) → `models` define the data. Controllers never contain business rules and `server.js` only starts the app.

## 7. Folder structure

```
PulseOps/
├── client/                      React frontend
│   ├── src/
│   │   ├── components/          Reusable UI (ui/ = buttons, fields, modals, badges…)
│   │   ├── context/             AuthContext, ToastContext
│   │   ├── hooks/               useDebounce
│   │   ├── layouts/             DashboardLayout, AuthLayout
│   │   ├── pages/               One file per screen (14 pages)
│   │   ├── routes/              AppRoutes, ProtectedRoute
│   │   ├── services/            api.js (Axios) + resources.js (API calls)
│   │   ├── utils/               helpers, validation
│   │   ├── test/ + __tests__/   Frontend tests (51)
│   │   └── App.jsx, main.jsx
│   ├── vercel.json              Single-page-app fallback for Vercel
│   └── .env.example
├── server/                      Express backend
│   ├── config/                  env, database, constants
│   ├── controllers/             HTTP handlers
│   ├── middleware/              auth, apiKeyAuth, validate, sanitize, rateLimiter, errorHandler
│   ├── models/                  User, Service, Incident, Timeline, Alert
│   ├── routes/                  One router per resource
│   ├── services/                alertService, incidentService, healthService, analyticsService…
│   ├── utils/                   fingerprint, ingestKey, token, pagination…
│   ├── validators/              express-validator rule sets
│   ├── tests/                   Backend tests (71)
│   ├── app.js                   Express app (importable by tests)
│   ├── server.js                Entry point
│   ├── seed.js                  Creates the admin (and optional demo data)
│   └── .env.example
├── docs/                        API docs, guides, Postman collection, checklists
├── screenshots/                 Screenshots for this README
├── .gitignore
├── package.json                 Root scripts (install-all, dev, test, build)
└── README.md
```

## 8. Database schema

Five collections. Timestamps (`createdAt`, `updatedAt`) are automatic unless noted.

**users**
| Field | Type | Notes |
|---|---|---|
| name | String | required, 2–60 |
| email | String | required, **unique**, lowercase |
| password | String | bcrypt hash, never returned (`select: false`) |
| role | String | `admin` \| `developer` (default developer) |
| isActive | Boolean | default true; false = cannot log in |

**services**
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| description | String | optional |
| environment | String | `development` \| `staging` \| `production` |
| owner | ObjectId → users | required |
| status | String | `operational` \| `degraded` \| `down` (calculated from incidents) |
| createdBy | ObjectId → users | |
| ingestKeyHash | String | SHA-256 of the alert API key; hidden from queries; sparse unique |
| ingestKeyCreatedAt | Date | |

Unique index on (`name`, `environment`).

**incidents**
| Field | Type | Notes |
|---|---|---|
| title, description | String | |
| serviceId | ObjectId → services | required |
| severity | String | `low` \| `medium` \| `high` \| `critical` |
| status | String | `open` \| `investigating` \| `resolved` |
| assignedTo | ObjectId → users | nullable |
| createdBy | ObjectId → users | `null` when created from an alert |
| fingerprint | String | for duplicate detection |
| occurrenceCount | Number | starts at 1 |
| firstOccurrence, lastOccurrence | Date | |
| resolvedAt | Date | nullable |

Indexes: (`status`,`severity`), (`serviceId`,`status`), (`assignedTo`,`status`), (`fingerprint`,`serviceId`,`status`), (`createdAt` desc).

**timelines**
| Field | Type | Notes |
|---|---|---|
| incidentId | ObjectId → incidents | indexed with createdAt |
| action | String | `incident_created`, `alert_received`, `severity_updated`, `status_changed`, `developer_assigned`, `details_updated`, `note_added`, `incident_resolved`, `incident_reopened` |
| details | String | |
| performedBy | ObjectId → users | `null` for system/alert |
| source | String | `user` \| `system` \| `alert` |
| createdAt | Date | only (entries are never edited) |

**alerts**
| Field | Type | Notes |
|---|---|---|
| serviceId | ObjectId → services | |
| message | String | |
| severity | String | as classified |
| source | String | who sent it |
| fingerprint | String | |
| incidentId | ObjectId → incidents | the incident it created or joined |
| receivedAt | Date | |

```mermaid
erDiagram
    USERS ||--o{ SERVICES : "owns"
    USERS ||--o{ INCIDENTS : "assigned to / created by"
    SERVICES ||--o{ INCIDENTS : "has"
    SERVICES ||--o{ ALERTS : "receives"
    INCIDENTS ||--o{ ALERTS : "groups"
    INCIDENTS ||--o{ TIMELINES : "has history"
    USERS ||--o{ TIMELINES : "performs"
```

Why timeline entries are a **separate collection** and not an array inside the incident: an incident that keeps receiving alerts would grow without limit, and MongoDB documents have a size cap. Separate documents stay small and can be paginated.

## 9. API documentation

Complete reference with real request/response examples: **[`docs/api.md`](docs/api.md)**. Overview:

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` · `POST /api/auth/logout` |
| Users | `GET /api/users` · `GET/PATCH/DELETE /api/users/:id` |
| Services | `GET/POST /api/services` · `GET/PATCH/DELETE /api/services/:id` · `POST/DELETE /api/services/:id/ingest-key` |
| Incidents | `GET/POST /api/incidents` · `GET/PATCH/DELETE /api/incidents/:id` · `GET /api/incidents/:id/timeline` · `POST /api/incidents/:id/notes` |
| Alerts | `POST /api/alerts/ingest` · `GET /api/alerts` · `GET /api/alerts/:id` |
| Dashboard | `GET /api/dashboard/stats` · `/recent-incidents` · `/analytics` (admin) |
| Public | `GET /api/status` · `GET /api/health` |

## 10. Installation

**Prerequisites:** Node.js 18 or newer (LTS recommended), npm, Git, a free MongoDB Atlas account.

```powershell
git clone <your-repository-url> PulseOps
cd PulseOps
npm run install-all
```

## 11. Environment variables

Copy the example files, then fill them in:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

**`server/.env`**

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | `development` locally, `production` when deployed |
| `MONGODB_URI` | MongoDB Atlas connection string (include the database name `pulseops`) |
| `JWT_SECRET` | Long random string used to sign login tokens (16+ characters) |
| `CLIENT_URL` | Frontend address(es) allowed by CORS, comma-separated. Local: `http://localhost:5173` |
| `DEDUPE_WINDOW_MINUTES` | Time window for grouping duplicate alerts (default 30) |
| `TRUST_PROXY_HOPS` | Proxies in front of the API (Render = 1) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin created by `npm run seed` |

**`client/.env`**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend base URL including `/api`, e.g. `http://localhost:5000/api` |

Never commit `.env` files. They are listed in `.gitignore`; only the `.env.example` files are shared.

## 12. Running locally

```powershell
cd server
npm run seed            # creates the admin from your .env
npm run seed:demo       # optional: sample services, incidents and alerts
cd ..
npm run dev             # starts backend (5000) and frontend (5173) together
```

Open http://localhost:5173 and log in with your `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Prefer two separate terminals? Run `npm run dev` inside `server` and inside `client`.

## 13. Testing

```powershell
npm test                 # backend (71 tests) then frontend (51 tests)
npm run test:server
npm run test:client
```

Plus a 61-request Postman collection and a manual checklist. Details: [`docs/testing.md`](docs/testing.md).

## 14. Screenshots

> Take these after running the app (see [`screenshots/README.md`](screenshots/README.md)) and save them with exactly these names.

| | |
|---|---|
| ![Login](screenshots/login.png) | ![Dashboard](screenshots/dashboard.png) |
| ![Incidents](screenshots/incidents.png) | ![Incident details with timeline](screenshots/incident-details.png) |
| ![Services](screenshots/services.png) | ![Alerts](screenshots/alerts.png) |
| ![Analytics](screenshots/analytics.png) | ![Public status page](screenshots/status-page.png) |

## 15. Deployment

MongoDB Atlas (database) + Render (backend) + Vercel (frontend). Full walkthrough, environment variables, and the cookie/CORS settings that make login work across the two hosts: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## 16. AI-assisted development

This section must describe what **actually** happened; do not edit it to claim anything that did not occur.

- The initial implementation of this project (architecture, backend, frontend, tests, documentation) was produced with **Claude**, an AI assistant from Anthropic, working through six phases. After each phase the code was built and the automated tests were run; results are recorded in [`docs/ai-usage.md`](docs/ai-usage.md) under "Verification log".
- Use of the **Code0** VS Code extension is documented by the developer in [`docs/ai-usage.md`](docs/ai-usage.md). That file is a template: fill it in with what you really did with Code0 (prompts, changes, bugs found), and delete anything that does not apply.
- All AI-generated code should be read, run and understood by the developer before submission. The interview questions in [`docs/INTERVIEW_QUESTIONS.md`](docs/INTERVIEW_QUESTIONS.md) are a good self-check.

## 17. Known limitations

The most important ones (full list in [`docs/known-limitations.md`](docs/known-limitations.md)):
- Two brand-new identical alerts arriving within milliseconds can create two incidents (later alerts are counted exactly).
- Severity classification is keyword rules, not machine learning.
- The status page shows current health only, with no history.
- Logging out does not invalidate an already-issued token (it expires after 7 days); deactivating a user does block them immediately.
- Login cookies between Vercel and Render are cross-site and can be blocked by strict browsers; the deployment guide explains the fix.
- No email/Slack notifications and no password reset.

## 18. Future enhancements

- Email, Slack or webhook notifications on new critical incidents.
- Refresh tokens and server-side session revocation.
- Password reset and email verification.
- Uptime history and past-incident log on the status page.
- Uniqueness guarantee for "one active incident per fingerprint" using a database-level rule.
- Per-service alert rules and on-call schedules.
- End-to-end browser tests (Playwright) and a CI pipeline (GitHub Actions) that runs all tests on every push.
- Optional real probes (HTTP health checks) so PulseOps can raise alerts itself.

## 19. Documentation index

| Document | What it is |
|---|---|
| [`docs/RUNNING_GUIDE.md`](docs/RUNNING_GUIDE.md) | Beginner guide: install, configure, run, test, deploy, push to GitHub |
| [`docs/api.md`](docs/api.md) | API reference with real examples |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Atlas + Render + Vercel |
| [`docs/testing.md`](docs/testing.md) | How to run and read every kind of test |
| [`docs/manual-testing-checklist.md`](docs/manual-testing-checklist.md) | Click-through checklist |
| [`docs/PulseOps.postman_collection.json`](docs/PulseOps.postman_collection.json) | Postman collection (+ environment file) |
| [`docs/known-limitations.md`](docs/known-limitations.md) | Honest limits |
| [`docs/INTERVIEW_QUESTIONS.md`](docs/INTERVIEW_QUESTIONS.md) | Interview questions and answers about this project |
| [`docs/ai-usage.md`](docs/ai-usage.md) | AI usage record (template to complete) |
