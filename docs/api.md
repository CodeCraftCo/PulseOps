# PulseOps API Documentation

Base URL (local): `http://localhost:5000/api`

All requests and responses use JSON. The examples below were produced by running the real backend, not typed by hand (IDs and timestamps will differ on your machine; long lists are shortened to two items).

## Contents
1. [Conventions](#conventions)
2. [Health](#health)
3. [Authentication](#authentication)
4. [Users](#users)
5. [Services](#services)
6. [Incidents](#incidents)
7. [Timeline and notes](#timeline-and-notes)
8. [Alerts](#alerts)
9. [Dashboard and analytics](#dashboard-and-analytics)
10. [Public status](#public-status)
11. [Status codes and error reference](#status-codes-and-error-reference)

## Conventions

**Response shape.** Every response has `success` (true/false).
- Success: `{ "success": true, "data": ..., "message": "..." }`. Lists also include `pagination`.
- Failure: `{ "success": false, "message": "...", "details": [...] }`. `details` appears for validation errors: `[{ "field": "email", "message": "Email is invalid" }]`.

**Authentication.** Logging in sets an **HTTP-only cookie** named `token` (valid 7 days). Browsers and Postman send it automatically. With curl, save it with `-c cookies.txt` and send it with `-b cookies.txt`. Alert ingestion is different: it uses an `x-api-key` header instead of a cookie.

**Pagination.** List endpoints accept `?page=1&limit=10` (limit is capped at 100) and return:
`"pagination": { "total": 42, "page": 1, "limit": 10, "totalPages": 5 }`

**IDs.** MongoDB ObjectIds (24 hex characters). A malformed id returns `400`; a well-formed id that does not exist returns `404`.

**Roles.** `admin` and `developer`. Role checks happen on the server for every request; hiding a button in the UI is never the only protection.

**Trying it from Windows PowerShell.** `curl` in PowerShell is an alias for another command, so use `curl.exe` as shown, or use PowerShell's own client:
```powershell
$body = '{"email":"admin@example.com","password":"YOUR_PASSWORD"}'
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/login -ContentType "application/json" -Body $body -SessionVariable session
Invoke-RestMethod -Uri http://localhost:5000/api/incidents -WebSession $session
```
(`-SessionVariable` / `-WebSession` keep the login cookie between calls.) Postman (see `docs/testing.md`) is the easiest option. Quoting JSON inside `curl.exe` on PowerShell is error-prone; if the examples below give "invalid JSON" errors, use `Invoke-RestMethod` or Postman instead.

---

## Health

### `GET /health`

**Who can call it:** Anyone

Checks that the API and database are running.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/health" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-19T06:51:25.419Z"
}
```


## Authentication

### `POST /auth/register`

**Who can call it:** Anyone (rate limited)

Creates a **developer** account. Any `role` sent by the client is ignored, so nobody can register themselves as an admin.

| Field | Rules |
|---|---|
| `name` | required, 2–60 characters |
| `email` | required, valid email, must be unused |
| `password` | required, 8–72 characters, at least one letter and one number |

**Success**

```bash
curl.exe -X POST "http://localhost:5000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name": "Asha Developer", "email": "asha@example.com", "password": "Passw0rd123"}'
```

Response `201`:

```json
{
  "success": true,
  "message": "Registration successful. Please log in.",
  "data": {
    "user": {
      "name": "Asha Developer",
      "email": "asha@example.com",
      "role": "developer",
      "isActive": true,
      "_id": "6b26296d73fafc4de1a64322",
      "createdAt": "2026-12-19T06:51:25.461Z",
      "updatedAt": "2026-12-19T06:51:25.461Z"
    }
  }
}
```

**Email already used**

```bash
curl.exe -X POST "http://localhost:5000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name": "Asha Developer", "email": "asha@example.com", "password": "Passw0rd123"}'
```

Response `409`:

```json
{
  "success": false,
  "message": "Email is already registered"
}
```

**Invalid input**

```bash
curl.exe -X POST "http://localhost:5000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name": "A", "email": "bad", "password": "123"}'
```

Response `400`:

```json
{
  "success": false,
  "message": "Validation failed",
  "details": [
    {
      "field": "name",
      "message": "Name must be 2-60 characters"
    },
    {
      "field": "email",
      "message": "Email is invalid"
    }
  ]
}
```


### `POST /auth/login`

**Who can call it:** Anyone (rate limited)

Checks the credentials and sets the `token` cookie. The same message is returned for an unknown email and a wrong password so attackers cannot discover which emails exist. A deactivated account gets `403`.

**Success**

```bash
curl.exe -X POST "http://localhost:5000/api/auth/login" \
  -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "Admin12345"}'
```

Response `200`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "6b262969f630dc5c05b111a3",
      "name": "Admin",
      "email": "admin@example.com",
      "role": "admin",
      "isActive": true,
      "createdAt": "2026-12-19T06:51:21.804Z",
      "updatedAt": "2026-12-19T06:51:21.804Z"
    }
  }
}
```

**Wrong password**

```bash
curl.exe -X POST "http://localhost:5000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "wrong-pass1"}'
```

Response `401`:

```json
{
  "success": false,
  "message": "Invalid email or password"
}
```


### `GET /auth/me`

**Who can call it:** Logged-in users

Returns the current user. The web app calls this on page load to restore the session.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/auth/me" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "6b262969f630dc5c05b111a3",
      "name": "Admin",
      "email": "admin@example.com",
      "role": "admin",
      "isActive": true,
      "createdAt": "2026-12-19T06:51:21.804Z",
      "updatedAt": "2026-12-19T06:51:21.804Z"
    }
  }
}
```


### `POST /auth/logout`

**Who can call it:** Anyone. Clears the `token` cookie. Response: `{ "success": true, "message": "Logged out" }`.

## Users

### `GET /users`

**Who can call it:** Admin

Lists users. Query: `search` (name or email), `role` (`admin`|`developer`), `isActive` (`true`|`false`), `page`, `limit`.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/users?limit=5" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b26296d73fafc4de1a64322",
      "name": "Asha Developer",
      "email": "asha@example.com",
      "role": "developer",
      "isActive": true,
      "createdAt": "2026-12-19T06:51:25.461Z",
      "updatedAt": "2026-12-19T06:51:25.461Z"
    },
    {
      "_id": "6b262969f630dc5c05b111a3",
      "name": "Admin",
      "email": "admin@example.com",
      "role": "admin",
      "isActive": true,
      "createdAt": "2026-12-19T06:51:21.804Z",
      "updatedAt": "2026-12-19T06:51:21.804Z"
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "limit": 5,
    "totalPages": 1
  }
}
```


### `GET /users/:id`

**Who can call it:** Admin, or the user themself. Returns `{ "data": { "user": {...} } }`. `403` for anyone else's profile (developers), `404` if missing.


### `PATCH /users/:id`

**Who can call it:** Admin (name, role, isActive of **other** users) or the user themself (own name and password)

Send only the fields to change. Changing a password needs `currentPassword` and only works on your own account. An admin cannot change their own role or active status.

| Field | Who | Notes |
|---|---|---|
| `name` | self or admin | 2–60 characters |
| `role` | admin, other users | `admin` or `developer` |
| `isActive` | admin, other users | boolean |
| `password` + `currentPassword` | self only | same rules as registration |

**Rename a user**

```bash
curl.exe -X PATCH "http://localhost:5000/api/users/6b26296d73fafc4de1a64322" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name": "Asha D."}'
```

Response `200`:

```json
{
  "success": true,
  "message": "User updated",
  "data": {
    "user": {
      "_id": "6b26296d73fafc4de1a64322",
      "name": "Asha D.",
      "email": "asha@example.com",
      "role": "developer",
      "isActive": true,
      "createdAt": "2026-12-19T06:51:25.461Z",
      "updatedAt": "2026-12-19T06:51:26.559Z"
    }
  }
}
```


### `DELETE /users/:id`

**Who can call it:** Admin. **Deactivates** the user (soft delete) so their incident history stays intact. An admin cannot deactivate themself (`400`). Deactivated users are rejected on their next request. Reactivate with `PATCH { "isActive": true }`.

## Services

### `GET /services`

**Who can call it:** Logged-in users

Lists services. Query: `search` (name), `environment` (`development`|`staging`|`production`), `status` (`operational`|`degraded`|`down`), `page`, `limit`. `status` is calculated automatically from unresolved incidents: any critical → `down`; any high or medium → `degraded`; otherwise `operational`.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/services?environment=production&limit=5" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b26296e73fafc4de1a64333",
      "name": "Payments API",
      "description": "Card and UPI payments",
      "environment": "production",
      "owner": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin",
        "email": "admin@example.com"
      },
      "status": "operational",
      "createdBy": "6b262969f630dc5c05b111a3",
      "createdAt": "2026-12-19T06:51:26.572Z",
      "updatedAt": "2026-12-19T06:51:26.572Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 5,
    "totalPages": 1
  }
}
```


### `GET /services/:id`

**Who can call it:** Logged-in users. Returns `{ "data": { "service": {...} } }`.


### `POST /services`

**Who can call it:** Admin

Creates a service. The pair (`name`, `environment`) must be unique.

| Field | Rules |
|---|---|
| `name` | required, 2–80 characters |
| `description` | optional, up to 500 characters |
| `environment` | required: `development`, `staging` or `production` |
| `owner` | required, id of an **active** user |

**Example**

```bash
curl.exe -X POST "http://localhost:5000/api/services" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name": "Payments API", "description": "Card and UPI payments", "environment": "production", "owner": "6b262969f630dc5c05b111a3"}'
```

Response `201`:

```json
{
  "success": true,
  "message": "Service created",
  "data": {
    "service": {
      "name": "Payments API",
      "description": "Card and UPI payments",
      "environment": "production",
      "owner": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin",
        "email": "admin@example.com"
      },
      "status": "operational",
      "createdBy": "6b262969f630dc5c05b111a3",
      "_id": "6b26296e73fafc4de1a64333",
      "createdAt": "2026-12-19T06:51:26.572Z",
      "updatedAt": "2026-12-19T06:51:26.572Z"
    }
  }
}
```


### `PATCH /services/:id`

**Who can call it:** Admin

Updates `name`, `description`, `environment` or `owner`. `status` cannot be set by hand.

**Example**

```bash
curl.exe -X PATCH "http://localhost:5000/api/services/6b26296e73fafc4de1a64333" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"description": "Handles card and UPI payments"}'
```

Response `200`:

```json
{
  "success": true,
  "message": "Service updated",
  "data": {
    "service": {
      "_id": "6b26296e73fafc4de1a64333",
      "name": "Payments API",
      "description": "Handles card and UPI payments",
      "environment": "production",
      "owner": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin",
        "email": "admin@example.com"
      },
      "status": "operational",
      "createdBy": "6b262969f630dc5c05b111a3",
      "createdAt": "2026-12-19T06:51:26.572Z",
      "updatedAt": "2026-12-19T06:51:26.601Z"
    }
  }
}
```


### `DELETE /services/:id`

**Who can call it:** Admin

Deletes a service and its resolved history. Refused with `409` while the service has unresolved incidents.

**Blocked by an open incident**

```bash
curl.exe -X DELETE "http://localhost:5000/api/services/6b26296e73fafc4de1a64333" \
  -b cookies.txt
```

Response `409`:

```json
{
  "success": false,
  "message": "Cannot delete: 2 unresolved incident(s) exist for this service"
}
```


### `POST /services/:id/ingest-key`

**Who can call it:** Admin

Creates (or replaces) the **alert API key** for this service. The key is returned **once**; only a hash is stored. Replacing a key immediately stops the old one from working.

**Example**

```bash
curl.exe -X POST "http://localhost:5000/api/services/6b26296e73fafc4de1a64333/ingest-key" \
  -b cookies.txt
```

Response `201`:

```json
{
  "success": true,
  "message": "Ingest key created. Copy it now - it will not be shown again.",
  "data": {
    "ingestKey": "pulse_<48 hex characters>",
    "createdAt": "2026-12-19T06:51:26.614Z"
  }
}
```


### `DELETE /services/:id/ingest-key`

**Who can call it:** Admin. Revokes the key. Alerts sent with it are rejected with `401` afterwards.

## Incidents

### `GET /incidents`

**Who can call it:** Logged-in users

Lists incidents, newest first. Query: `status` (`open`|`investigating`|`resolved`), `severity` (`low`|`medium`|`high`|`critical`), `serviceId`, `assignedTo` (a user id or `me`), `search` (title/description), `sort` (`createdAt`, `-createdAt`, `lastOccurrence`, `-lastOccurrence`), `page`, `limit`.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/incidents?severity=medium&status=open&limit=5" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b26296e73fafc4de1a64343",
      "title": "Checkout is slow",
      "description": "p95 latency above 4s",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production",
        "status": "degraded"
      },
      "severity": "medium",
      "status": "open",
      "assignedTo": null,
      "createdBy": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin",
        "email": "admin@example.com"
      },
      "fingerprint": null,
      "occurrenceCount": 1,
      "resolvedAt": null,
      "firstOccurrence": "2026-12-19T06:51:26.625Z",
      "lastOccurrence": "2026-12-19T06:51:26.625Z",
      "createdAt": "2026-12-19T06:51:26.626Z",
      "updatedAt": "2026-12-19T06:51:26.626Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 5,
    "totalPages": 1
  }
}
```


### `GET /incidents/:id`

**Who can call it:** Logged-in users. Returns the incident with its service, assignee and reporter filled in. `createdBy` is `null` for incidents created automatically from alerts.


### `POST /incidents`

**Who can call it:** Logged-in users

Creates an incident and writes the first timeline entry. Only admins may set `assignedTo`. A new incident cannot be created as `resolved`.

| Field | Rules |
|---|---|
| `title` | required, 3–150 characters |
| `description` | optional, up to 2000 characters |
| `serviceId` | required, id of an existing service |
| `severity` | required: `low`, `medium`, `high`, `critical` |
| `status` | optional: `open` (default) or `investigating` |
| `assignedTo` | optional, admin only, id of an active user |

**Success**

```bash
curl.exe -X POST "http://localhost:5000/api/incidents" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"title": "Checkout is slow", "description": "p95 latency above 4s", "serviceId": "6b26296e73fafc4de1a64333", "severity": "medium"}'
```

Response `201`:

```json
{
  "success": true,
  "message": "Incident created",
  "data": {
    "incident": {
      "_id": "6b26296e73fafc4de1a64343",
      "title": "Checkout is slow",
      "description": "p95 latency above 4s",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production",
        "status": "degraded"
      },
      "severity": "medium",
      "status": "open",
      "assignedTo": null,
      "createdBy": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin",
        "email": "admin@example.com"
      },
      "fingerprint": null,
      "occurrenceCount": 1,
      "resolvedAt": null,
      "firstOccurrence": "2026-12-19T06:51:26.625Z",
      "lastOccurrence": "2026-12-19T06:51:26.625Z",
      "createdAt": "2026-12-19T06:51:26.626Z",
      "updatedAt": "2026-12-19T06:51:26.626Z"
    }
  }
}
```

**Invalid input**

```bash
curl.exe -X POST "http://localhost:5000/api/incidents" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"title": "x", "serviceId": "6b26296e73fafc4de1a64333", "severity": "catastrophic"}'
```

Response `400`:

```json
{
  "success": false,
  "message": "Validation failed",
  "details": [
    {
      "field": "title",
      "message": "Title must be 3-150 characters"
    },
    {
      "field": "severity",
      "message": "Severity must be one of: low, medium, high, critical"
    }
  ]
}
```


### `PATCH /incidents/:id`

**Who can call it:** Admin: everything. Assigned developer: `title`, `description`, and `status` (`investigating` or `resolved`) only

Send only changed fields. Every change writes a timeline entry. Setting `status` to `resolved` fills `resolvedAt`; an admin moving it back reopens it. Set `assignedTo` to `null` to unassign. The service health is recalculated.

**Assign and raise severity**

```bash
curl.exe -X PATCH "http://localhost:5000/api/incidents/6b26296e73fafc4de1a64343" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"assignedTo": "6b26296d73fafc4de1a64322", "severity": "high"}'
```

Response `200`:

```json
{
  "success": true,
  "message": "Incident updated",
  "data": {
    "incident": {
      "_id": "6b26296e73fafc4de1a64343",
      "title": "Checkout is slow",
      "description": "p95 latency above 4s",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production",
        "status": "degraded"
      },
      "severity": "high",
      "status": "open",
      "assignedTo": {
        "_id": "6b26296d73fafc4de1a64322",
        "name": "Asha D.",
        "email": "asha@example.com"
      },
      "createdBy": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin",
        "email": "admin@example.com"
      },
      "fingerprint": null,
      "occurrenceCount": 1,
      "resolvedAt": null,
      "firstOccurrence": "2026-12-19T06:51:26.625Z",
      "lastOccurrence": "2026-12-19T06:51:26.625Z",
      "createdAt": "2026-12-19T06:51:26.626Z",
      "updatedAt": "2026-12-19T06:51:26.702Z"
    }
  }
}
```


### `DELETE /incidents/:id`

**Who can call it:** Admin. Permanently deletes the incident, its timeline and its alerts.

## Timeline and notes

### `GET /incidents/:id/timeline`

**Who can call it:** Logged-in users

Returns the history of an incident, oldest first. Each entry has an `action` (`incident_created`, `alert_received`, `severity_updated`, `status_changed`, `developer_assigned`, `details_updated`, `note_added`, `incident_resolved`, `incident_reopened`), `details`, `performedBy` (null for the system) and `source` (`user`, `system` or `alert`).

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/incidents/6b26296e73fafc4de1a64343/timeline" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b26296e73fafc4de1a64345",
      "incidentId": "6b26296e73fafc4de1a64343",
      "action": "incident_created",
      "details": "Incident created with severity \"medium\"",
      "performedBy": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin"
      },
      "source": "user",
      "createdAt": "2026-12-19T06:51:26.630Z"
    },
    {
      "_id": "6b26296e73fafc4de1a6435e",
      "incidentId": "6b26296e73fafc4de1a64343",
      "action": "severity_updated",
      "details": "Severity changed from medium to high",
      "performedBy": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin"
      },
      "source": "user",
      "createdAt": "2026-12-19T06:51:26.705Z"
    }
  ]
}
```


### `POST /incidents/:id/notes`

**Who can call it:** Admin, the assigned developer, or the person who reported the incident

Adds an investigation note (1–2000 characters) as a timeline entry.

**Example**

```bash
curl.exe -X POST "http://localhost:5000/api/incidents/6b26296e73fafc4de1a64343/notes" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"note": "Connection pool looks exhausted."}'
```

Response `201`:

```json
{
  "success": true,
  "message": "Note added",
  "data": {
    "entry": {
      "incidentId": "6b26296e73fafc4de1a64343",
      "action": "note_added",
      "details": "Connection pool looks exhausted.",
      "performedBy": {
        "_id": "6b262969f630dc5c05b111a3",
        "name": "Admin"
      },
      "source": "user",
      "_id": "6b26296e73fafc4de1a6436a",
      "createdAt": "2026-12-19T06:51:26.731Z"
    }
  }
}
```


## Alerts

### `POST /alerts/ingest`

**Who can call it:** External applications, using the service's API key in the `x-api-key` header (rate limited to 120 requests per minute per IP)

Receives an alert, classifies its severity, and either **creates an incident** (`201`) or **groups it into an existing one** (`200`).

| Field | Rules |
|---|---|
| `message` | required, 3–1000 characters |
| `severity` | optional: `low`/`medium`/`high`/`critical`. Never lowered below what the message text suggests (for example "fatal" forces `critical`) |
| `source` | optional, up to 80 characters (default `api`) |
| `serviceId` | optional; if sent it must match the key's service (`403` otherwise) |

**Duplicate rule:** two alerts are duplicates when they come from the same service and their messages are equal after numbers, ids, IP addresses and timestamps are removed, and an unresolved incident with that fingerprint was last seen within `DEDUPE_WINDOW_MINUTES` (default 30). A duplicate increases `occurrenceCount` and updates `lastOccurrence` instead of creating a new incident. At 10 occurrences the severity is raised to at least `high`, at 25 to `critical`.

**New incident**

```bash
curl.exe -X POST "http://localhost:5000/api/alerts/ingest" \
  -H "x-api-key: pulse_YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{"message": "Timeout after 3021ms calling user-db", "severity": "medium", "source": "payments-api"}'
```

Response `201`:

```json
{
  "success": true,
  "message": "Incident created from alert",
  "data": {
    "alertId": "6b26296e73fafc4de1a64375",
    "incidentId": "6b26296e73fafc4de1a64373",
    "deduplicated": false,
    "occurrenceCount": 1,
    "severity": "medium"
  }
}
```

**Duplicate: same error, different number**

```bash
curl.exe -X POST "http://localhost:5000/api/alerts/ingest" \
  -H "x-api-key: pulse_YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{"message": "Timeout after 98ms calling user-db", "source": "payments-api"}'
```

Response `200`:

```json
{
  "success": true,
  "message": "Alert grouped into an existing incident",
  "data": {
    "alertId": "6b26296e73fafc4de1a6437e",
    "incidentId": "6b26296e73fafc4de1a64373",
    "deduplicated": true,
    "occurrenceCount": 2,
    "severity": "medium"
  }
}
```

**Missing API key**

```bash
curl.exe -X POST "http://localhost:5000/api/alerts/ingest" \
  -H "Content-Type: application/json" \
  -d '{"message": "No key"}'
```

Response `401`:

```json
{
  "success": false,
  "message": "API key required. Send it in the x-api-key header."
}
```


### `GET /alerts`

**Who can call it:** Logged-in users

Lists received alerts, newest first. Query: `serviceId`, `severity`, `incidentId`, `search` (message), `page`, `limit`.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/alerts?limit=3" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b26296e73fafc4de1a6437e",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production"
      },
      "message": "Timeout after 98ms calling user-db",
      "severity": "medium",
      "source": "payments-api",
      "fingerprint": "9c84e3cce7c22da8bce5bd0e1acfb36aef4dfe2bd232bff35f65ab2606cec69c",
      "incidentId": {
        "_id": "6b26296e73fafc4de1a64373",
        "title": "Timeout after 3021ms calling user-db",
        "severity": "medium",
        "status": "open",
        "occurrenceCount": 2
      },
      "receivedAt": "2026-12-19T06:51:26.772Z"
    },
    {
      "_id": "6b26296e73fafc4de1a64375",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production"
      },
      "message": "Timeout after 3021ms calling user-db",
      "severity": "medium",
      "source": "payments-api",
      "fingerprint": "9c84e3cce7c22da8bce5bd0e1acfb36aef4dfe2bd232bff35f65ab2606cec69c",
      "incidentId": {
        "_id": "6b26296e73fafc4de1a64373",
        "title": "Timeout after 3021ms calling user-db",
        "severity": "medium",
        "status": "open",
        "occurrenceCount": 2
      },
      "receivedAt": "2026-12-19T06:51:26.754Z"
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "limit": 3,
    "totalPages": 1
  }
}
```


### `GET /alerts/:id`

**Who can call it:** Logged-in users

Returns one alert with its service and incident.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/alerts/6b26296e73fafc4de1a6437e" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "alert": {
      "_id": "6b26296e73fafc4de1a6437e",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production"
      },
      "message": "Timeout after 98ms calling user-db",
      "severity": "medium",
      "source": "payments-api",
      "fingerprint": "9c84e3cce7c22da8bce5bd0e1acfb36aef4dfe2bd232bff35f65ab2606cec69c",
      "incidentId": {
        "_id": "6b26296e73fafc4de1a64373",
        "title": "Timeout after 3021ms calling user-db",
        "severity": "medium",
        "status": "open",
        "occurrenceCount": 2
      },
      "receivedAt": "2026-12-19T06:51:26.772Z"
    }
  }
}
```


## Dashboard and analytics

### `GET /dashboard/stats`

**Who can call it:** Logged-in users

Totals, counts by severity and status, and service health, all calculated from MongoDB. "Open" means unresolved (open + investigating); "critical" means unresolved critical incidents.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/dashboard/stats" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "totals": {
      "services": 1,
      "incidents": 2,
      "open": 2,
      "critical": 0,
      "resolved": 0
    },
    "bySeverity": {
      "low": 0,
      "medium": 1,
      "high": 1,
      "critical": 0
    },
    "byStatus": {
      "open": 2,
      "investigating": 0,
      "resolved": 0
    },
    "serviceHealth": {
      "operational": 0,
      "degraded": 1,
      "down": 0
    },
    "services": [
      {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production",
        "status": "degraded"
      }
    ]
  }
}
```


### `GET /dashboard/recent-incidents`

**Who can call it:** Logged-in users

Newest incidents. Query: `limit` (1–20, default 5).

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/dashboard/recent-incidents?limit=2" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b26296e73fafc4de1a64373",
      "title": "Timeout after 3021ms calling user-db",
      "description": "Timeout after 3021ms calling user-db",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production"
      },
      "severity": "medium",
      "status": "open",
      "assignedTo": null,
      "createdBy": null,
      "fingerprint": "9c84e3cce7c22da8bce5bd0e1acfb36aef4dfe2bd232bff35f65ab2606cec69c",
      "occurrenceCount": 2,
      "firstOccurrence": "2026-12-19T06:51:26.754Z",
      "lastOccurrence": "2026-12-19T06:51:26.772Z",
      "resolvedAt": null,
      "createdAt": "2026-12-19T06:51:26.758Z",
      "updatedAt": "2026-12-19T06:51:26.773Z"
    },
    {
      "_id": "6b26296e73fafc4de1a64343",
      "title": "Checkout is slow",
      "description": "p95 latency above 4s",
      "serviceId": {
        "_id": "6b26296e73fafc4de1a64333",
        "name": "Payments API",
        "environment": "production"
      },
      "severity": "high",
      "status": "open",
      "assignedTo": {
        "_id": "6b26296d73fafc4de1a64322",
        "name": "Asha D."
      },
      "createdBy": "6b262969f630dc5c05b111a3",
      "fingerprint": null,
      "occurrenceCount": 1,
      "resolvedAt": null,
      "firstOccurrence": "2026-12-19T06:51:26.625Z",
      "lastOccurrence": "2026-12-19T06:51:26.625Z",
      "createdAt": "2026-12-19T06:51:26.626Z",
      "updatedAt": "2026-12-19T06:51:26.702Z"
    }
  ]
}
```


### `GET /dashboard/analytics`

**Who can call it:** Admin

Trend data. Query: `days` (7–90, default 14). Returns incidents and alerts per day, mean time to resolve in minutes (`null` if none resolved), the five services with the most incidents, total alerts, and how many duplicate alerts were grouped.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/dashboard/analytics?days=7" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "days": 7,
    "incidentsPerDay": [
      {
        "date": "2026-12-13",
        "count": 0
      },
      {
        "date": "2026-12-14",
        "count": 0
      }
    ],
    "alertsPerDay": [
      {
        "date": "2026-12-13",
        "count": 0
      },
      {
        "date": "2026-12-14",
        "count": 0
      }
    ],
    "meanTimeToResolveMinutes": null,
    "resolvedCount": 0,
    "topServices": [
      {
        "incidents": 2,
        "name": "Payments API",
        "environment": "production"
      }
    ],
    "totalAlerts": 2,
    "duplicatesGrouped": 1
  }
}
```


## Public status

### `GET /status`

**Who can call it:** **Anyone, no login**

Powers the public status page. It exposes only each service's name, environment and health: no ids, owners, descriptions or incident details. `overall` is `operational`, `degraded` or `major_outage`; `availability` is the percentage of services currently operational (`null` when there are no services). Cached for 15 seconds.

**Example**

```bash
curl.exe -X GET "http://localhost:5000/api/status" \
  -b cookies.txt
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "overall": "degraded",
    "availability": 0,
    "services": [
      {
        "name": "Payments API",
        "environment": "production",
        "status": "degraded"
      }
    ],
    "updatedAt": "2026-12-19T06:51:26.856Z"
  }
}
```


## Status codes and error reference

| Code | Meaning | Typical cause |
|---|---|---|
| `200` | OK | Successful read/update; alert grouped into an existing incident |
| `201` | Created | New user, service, incident, note, API key, or incident from an alert |
| `400` | Bad request | Failed validation, malformed id, malformed JSON, invalid business rule (e.g. assigning an inactive user) |
| `401` | Unauthenticated | No/expired/invalid login cookie, deactivated account, missing or wrong API key, wrong password |
| `403` | Forbidden | Logged in but not allowed (e.g. developer calling an admin endpoint) |
| `404` | Not found | Record does not exist, unknown route |
| `409` | Conflict | Duplicate email, duplicate service name in an environment, deleting a service with open incidents |
| `429` | Too many requests | Rate limit hit |
| `500` | Server error | Unexpected bug. In production the message is generic and no stack trace is shown |

Examples:

**Not logged in**

```bash
curl.exe -X GET "http://localhost:5000/api/incidents" \
  -b cookies.txt
```

Response `401`:

```json
{
  "success": false,
  "message": "Authentication required. Please log in."
}
```


**Logged in as a developer, calling an admin endpoint**

```bash
curl.exe -X POST "http://localhost:5000/api/services" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name": "X", "environment": "production", "owner": "6b26296d73fafc4de1a64322"}'
```

Response `403`:

```json
{
  "success": false,
  "message": "You do not have permission to perform this action"
}
```


**Valid id that does not exist**

```bash
curl.exe -X GET "http://localhost:5000/api/incidents/64b64b64b64b64b64b64b64b" \
  -b cookies.txt
```

Response `404`:

```json
{
  "success": false,
  "message": "Incident not found"
}
```


**Malformed id**

```bash
curl.exe -X GET "http://localhost:5000/api/incidents/not-an-id" \
  -b cookies.txt
```

Response `400`:

```json
{
  "success": false,
  "message": "Validation failed",
  "details": [
    {
      "field": "id",
      "message": "Invalid id"
    }
  ]
}
```

