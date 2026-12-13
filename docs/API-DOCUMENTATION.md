# API Documentation

## Status

Milestone 2 added PostgreSQL-ready persistence and JWT authentication.
Milestone 3 adds the AI Companion chat endpoint, the unified domain schema and
subsequent migrations, profile/preferences endpoints (with computed age from `date_of_birth`),
and ownership-scoped CRUD endpoints across all six modules. Both the web and
mobile applications consume these authenticated endpoints (web Care/Family via
`web/src/features/*/api.ts`; mobile Care/Family via `mobile/src/services/*.ts`).
The health endpoints and public catalogue routes remain public. Access and
refresh tokens use persisted server sessions; refresh rotation preserves one
session id, while logout revokes that session. Login failures are throttled per
client IP and normalized email. Email verification and password recovery are
not implemented because no email delivery provider is configured.

Base URL (local): `http://127.0.0.1:8000`. The web and mobile defaults point at
port **8010**, so start the server with `--port 8010` when using them, or set
`VITE_API_BASE_URL` / `EXPO_PUBLIC_API_BASE_URL`.

## Implemented endpoints

### `GET /health`

Unversioned liveness probe for load balancers and uptime checks.

**Response `200`**

```json
{
  "status": "ok",
  "service": "Elderly Companion API",
  "version": "0.1.0",
  "environment": "development"
}
```

### `GET /api/v1/health`

Versioned liveness probe for API clients. Returns the same schema as `/health`.

### `POST /api/v1/auth/register`

Creates an account and returns the public profile. Tokens are **not** returned
here; sign in with `/auth/login` so credential checks and token issuance stay in
one place.

**Request**

```json
{
  "full_name": "Kamala Devi",
  "email": "kamala@example.com",
  "password": "safePass1",
  "preferred_language": "kn"
}
```

`full_name` is 2-120 characters after trimming. `password` is 8-128 characters
and must contain at least one letter and one digit. `preferred_language` is one
of `en`, `hi`, `kn` (default `en`).

**Response `201`**

```json
{
  "id": "3f0c8e4a-6b1e-4c33-9a5d-0f4e2a6b7c11",
  "full_name": "Kamala Devi",
  "email": "kamala@example.com",
  "preferred_language": "kn",
  "is_active": true,
  "created_at": "2026-12-12T09:00:00Z",
  "updated_at": "2026-12-12T09:00:00Z"
}
```

Passwords and hashes are never returned. Emails are stored lowercase. A
duplicate address returns `409` with code `email_already_registered`, including
when two requests race past the pre-check (the unique index is authoritative).

### `POST /api/v1/auth/login`

Exchanges credentials for a token pair. Unknown email and wrong password return
the **same** `401 invalid_credentials` response to reduce account enumeration;
an unknown email still performs a dummy Argon2 verification to equalise timing.

**Request**

```json
{ "email": "kamala@example.com", "password": "safePass1" }
```

**Response `200`**

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 1800
}
```

An inactive account returns `403` with code `inactive_account` after the password
is verified. Credentials are never logged. Repeated failures are limited by
`AUTH_LOGIN_RATE_LIMIT_ATTEMPTS` within
`AUTH_LOGIN_RATE_LIMIT_WINDOW_SECONDS`; `429 auth_rate_limited` includes a
`Retry-After` header. The limiter is process-local.

### `GET /api/v1/auth/me`

Returns the current user's public profile.

**Header**: `Authorization: Bearer <access token>`

**Response `200`**: same body as `POST /auth/register`.

| Situation                             | Status | Code                  |
| ------------------------------------- | ------ | --------------------- |
| Missing header                        | 401    | `missing_token`       |
| Malformed / wrong signature           | 401    | `invalid_token`       |
| Expired access token                  | 401    | `expired_token`       |
| Refresh token sent as an access token | 401    | `invalid_token`       |
| Valid token for an inactive account   | 403    | `inactive_account`    |

### `POST /api/v1/auth/refresh`

Exchanges a refresh token for a new pair. Accepts `refresh_token` or the alias
`token`. An access token is rejected with `401 invalid_token`.

**Request**

```json
{ "refresh_token": "<jwt>" }
```

**Response `200`**: same body as `/auth/login`.

Refresh rotates the stored token hash in the existing session. Reusing the old
refresh token fails. Access tokens remain valid until expiry unless that session
is revoked.

### `POST /api/v1/auth/logout`

Accepts `{"refresh_token":"<jwt>"}` and revokes its server-side session.
Logout is idempotent and returns `204`. Protected APIs reject access tokens
bound to a revoked session.

### `POST /api/v1/ai/chat`

Sends one message to the configured LLM provider and returns the assistant's
answer. Guests use bounded ephemeral history supplied by the client. Signed-in
users have each successful turn persisted in an owned conversation, retrievable
and deletable through `/api/v1/conversations`. Authenticated quotas are
database-backed; guest IP throttling remains process-local.

**Request**

```json
{
  "message": "How do I send a photo on WhatsApp?",
  "language": "en",
  "conversation_id": "session-12345678",
  "history": [
    { "role": "user", "content": "I want to learn WhatsApp." },
    { "role": "assistant", "content": "Tap the green WhatsApp icon." }
  ]
}
```

| Field             | Rules                                                        |
| ----------------- | ------------------------------------------------------------ |
| `message`         | Required, trimmed, 1-4000 characters; `AI_MAX_MESSAGE_CHARS` (default 1000) also applies |
| `language`        | `en` (default), `hi` or `kn`                                 |
| `conversation_id` | Optional, 8-64 characters of `A-Z a-z 0-9 _ -`; generated when omitted |
| `history`         | Optional, at most 50 turns of 1-1000 characters; roles must be `user` or `assistant` |

Unknown fields are rejected. The service keeps only the newest
`AI_MAX_HISTORY_MESSAGES` turns (default 12) and stops at an 8,000-character
context budget. A system prompt is added on the server; clients cannot supply
one.

**Response `200`**

```json
{
  "reply": "1. Open WhatsApp.\n2. Open the chat with the person.\n3. Tap the camera button.",
  "conversation_id": "session-12345678",
  "language": "en",
  "provider": "openai",
  "model": "gpt-4o-mini",
  "created_at": "2026-12-12T09:15:00Z",
  "safety_notice": null,
  "usage": { "prompt_tokens": 180, "completion_tokens": 120 }
}
```

`safety_notice` is `null` for a normal answer. When a reply is replaced for
safety it contains a reason code (`secret_request`, `completion_claim`,
`medical_claim`); `reply` is then a fixed, localized safe message. `usage` is
`null` when the provider does not report token counts.

**Errors**

| Status | Code                      | Meaning                                        |
| ------ | ------------------------- | ---------------------------------------------- |
| 422    | `validation_error`        | Invalid JSON, language, history or unknown field |
| 422    | `empty_message`           | Blank message                                  |
| 422    | `message_too_long`        | Over `AI_MAX_MESSAGE_CHARS`                    |
| 429    | `rate_limited`            | Too many requests; includes `Retry-After` and `details.retry_after_seconds` |
| 502    | `ai_provider_error`       | Provider unreachable, rejected or unusable     |
| 503    | `ai_not_configured`       | `AI_API_KEY` missing on the server             |
| 503    | `ai_provider_unsupported` | Unknown `AI_PROVIDER`                          |
| 504    | `ai_timeout`              | Provider exceeded `AI_TIMEOUT_SECONDS`         |

Provider responses that are explicitly temporary (`429`, `500`, `502`, `503`,
`504`) are retried once after a short pause before `ai_provider_error` is
returned, because hosted models report those under short capacity spikes.
Client errors such as `400`/`401` are never retried.

**Safety guarantees**

- The assistant is instructed never to ask for OTPs, UPI PINs, banking
  passwords, card numbers or CVVs, never to claim a payment/booking/upload was
  completed, never to invent government procedures or links, and never to
  diagnose or prescribe. Emergencies are directed to 112.
- Replies are screened server-side; unsafe answers are replaced rather than
  shown. Only a reason code is logged, never the conversation text.
- The model has no tools, no code execution and no database access.


### Why there is no logout endpoint

Access tokens are stateless JWTs with no server-side session store or denylist.
A logout endpoint could not revoke anything and would suggest a protection that
does not exist. Clients discard tokens locally; short access lifetimes bound
exposure. Add a token-store/denylist first if server-side revocation is needed.

### Profile and preferences (`/api/v1/profile`)

All routes require `Authorization: Bearer <access token>`.

- `GET /api/v1/profile`: Returns the authenticated user's combined account and
  `UserProfile` details (`user_id`, `full_name`, `email`, `preferred_language`,
  `date_of_birth`, computed `age`, `gender`, `phone`, `created_at`, `updated_at`).
  `age` is calculated from `date_of_birth` and never stored separately.
- `PATCH /api/v1/profile`: Updates supplied profile fields (`full_name`,
  `preferred_language`, `date_of_birth`, `gender`, `phone`). Passing `null`
  clears optional fields (`date_of_birth`, `gender`, `phone`); `full_name` and
  `preferred_language` cannot be cleared.
- `GET /api/v1/profile/preferences`: Returns `UserPreference` (`text_scale`,
  `theme`, `brightness`, `high_contrast`, `read_aloud`, `speech_speed`,
  `simplified_navigation`, `notification_reminders`, `notification_family`,
  `updated_at`). One row exists per user and is created with the account.
- `PATCH /api/v1/profile/preferences`: Updates supplied preference fields.
  `text_scale` is validated to `80`–`150` in steps of `5`; `brightness` to
  `50`–`100` in steps of `5`; `theme` is one of `teal_sage` (the official
  default), `ocean_blue`, `warm_sand`, `forest_green`, `black_white`,
  `lavender_calm`. Supplying `null` for any
  preference is rejected (`extra="forbid"` on unknown fields).

### Domain CRUD and catalogue endpoints

Protected (authenticated, ownership-scoped per `user_id`):

- **Conversations:** `/api/v1/conversations` and `/api/v1/conversations/{id}/messages`
- **Elderly Care:** `/api/v1/care/doctors`, `/api/v1/care/facilities`,
  `/api/v1/care/appointments`, `/api/v1/care/medications`,
  `/api/v1/care/health-records`, `/api/v1/care/documents`,
  `/api/v1/care/reminders`, `/api/v1/care/routines`, `/api/v1/care/wellness`,
  `/api/v1/care/events`
- **Family Companion:** `/api/v1/family/contacts`, `/api/v1/family/invitations`,
  `/api/v1/family/permissions`, `/api/v1/family/emergency-contacts`, and
  append-only `/api/v1/family/consent-records`, `/api/v1/family/assistance-requests`

Family shared-data routes (`/api/v1/family/shared-links` and
`/api/v1/family/shared/{owner_id}/{profile|reminders|wellness|care|requests}`)
require an accepted invitation and the matching permission for every read.
Owners create and cancel assistance requests; linked family accounts can read
and update them only while the owner has granted `requests` permission. Family
consent can be changed or revoked by the owner at any time. Invitation status
is derived as expired by clients when a pending invitation passes `expires_at`.
- **Learning & Practice:** `/api/v1/learning/enrolments`,
  `/api/v1/learning/progress`, `/api/v1/practice/attempts`
- **Digital Services:** `/api/v1/services/saved`, `/api/v1/services/applications`

Public catalogue endpoints:

- `GET /api/v1/learning/categories`, `GET /api/v1/learning/courses`,
  `GET /api/v1/learning/courses/{course_id}/lessons`,
  `GET /api/v1/learning/resources`, `GET /api/v1/practice/simulations`
- `GET /api/v1/services/categories`, `GET /api/v1/services/directory`

Learning and Digital Services catalogue endpoints accept the optional `locale`
query parameter with `en`, `hi` or `kn`; it defaults to `en`. Records use the
requested translation when present, then an English translation, then existing
canonical fields. Each response includes `requested_locale`, `resolved_locale`
and `is_fallback`. `resolved_locale` is `null` when canonical fields were used,
so clients do not mislabel untranslated content. Lesson responses include
`content` and its derived numbered `steps` in the same resolved language as the
title and summary. `steps` are extracted from, and do not replace or modify, the
authored lesson text. For example,
a Hindi request served by English translation includes
`{"requested_locale":"hi","resolved_locale":"en","is_fallback":true}`.
Unsupported locales return the standard 422 `validation_error` envelope.

`GET /api/v1/learning/resources` accepts `course_slug`, `lesson_slug` and the
optional `locale`. It returns only curated resources relevant to that lesson;
each includes localized descriptive text and official destinations. Android
clients launch the installed application when available and fall back to its
official website. No database rows are created for this static directory.

Migration `0010_learning_catalogue` adds the original published catalogue:
8 categories, 5 beginner courses and 32 lessons. Additive migration
`0012_remaining_learning_topics` publishes 3 more courses and 12 lessons.
Together the catalogue has 8 courses and 44 lessons with EN/HI/KN translations.
These migrations create no learner accounts or progress records. Category
responses include `course_count` and `lesson_count` for published content.

Learning enrolments, lesson progress and practice attempts require a signed-in
user and are scoped to that user. Both Web and Mobile support device-local guest
progress; signing in uses the existing owner-scoped enrolment, lesson-progress
and practice-attempt endpoints. The quiz records only its score and completion,
not the learner's selected answers.

Digital Services category and directory entries include localized names and
descriptions, plus `is_verified` and nullable `verified_at` metadata. Clients
only make a directory URL actionable when it is marked verified and uses
HTTPS. No service endpoint submits an application or performs a transaction.

### Documentation endpoints

| Path            | Purpose        |
| --------------- | -------------- |
| `/docs`         | Swagger UI     |
| `/redoc`        | ReDoc          |
| `/openapi.json` | OpenAPI schema |

## Error envelope

All handled errors use a consistent shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "details": []
  }
}
```

| Code                      | Typical status | Meaning                                  |
| ------------------------- | -------------- | ---------------------------------------- |
| `app_error`               | 400+           | Expected application error               |
| `http_error`              | 404 / 405 etc. | HTTP-level error from Starlette/FastAPI  |
| `validation_error`        | 422            | Request body/query validation failed     |
| `internal_error`          | 500            | Unexpected failure (details are hidden)  |
| `email_already_registered`| 409            | Email is already in use                  |
| `invalid_credentials`     | 401            | Wrong email or password (same message)   |
| `inactive_account`        | 403            | Account has been deactivated             |
| `missing_token`           | 401            | Protected route called without a token   |
| `invalid_token`           | 401            | Token is malformed, wrong type or unknown|
| `expired_token`           | 401            | Access or refresh token has expired      |
| `empty_message`           | 422            | AI chat message was blank after trimming |
| `message_too_long`        | 422            | AI chat message exceeds the configured limit |
| `rate_limited`            | 429            | AI chat request limit reached (with `Retry-After`) |
| `auth_rate_limited`       | 429            | Login attempts limited for this IP and account key |
| `ai_not_configured`       | 503            | AI provider key is not set on the server |
| `ai_provider_unsupported` | 503            | `AI_PROVIDER` is not recognised          |
| `ai_provider_error`       | 502            | AI provider failed or returned unusable data |
| `ai_timeout`              | 504            | AI provider did not answer in time       |

## CORS

Allowed browser origins are configured through `CORS_ORIGINS`
(comma-separated). Defaults cover local development:

- `http://localhost:5173`, `http://127.0.0.1:5173` (Vite web)
- `http://localhost:8081`, `http://127.0.0.1:8081` (Expo web)

Mobile native requests are not subject to browser CORS.

## Conventions

- Business routes live under `/api/v1`.
- Requests and responses are validated with Pydantic schemas.
- Protected routes require `Authorization: Bearer <access token>`.
- AI and speech calls are proxied through the backend; clients never call
  providers directly and never hold provider keys.
- AI chat accepts guests; signed-in turns are saved to the authenticated
  account. Authenticated requests use a database-backed rolling account limit;
  guest requests use the process-local IP limiter.
- Response models are declared on every endpoint.

## Completion workflow endpoints

- `POST /ai/chat` persists the user and assistant turn for authenticated
  accounts. Guest conversations remain temporary. `persisted` in the response
  states whether the turn was saved. Saved history uses the existing
  `/conversations` owner-scoped APIs.
- `/admin/learning/{categories,courses,lessons}` and `/admin/services[/categories]`
  provide administrator-only CRUD. Publishing learning content requires
  complete English, Hindi and Kannada required fields. Service entries remain
  inactive until published and are never auto-verified.
- `python -m scripts.promote_admin <existing-account-email>` (run in the
  backend directory) explicitly promotes an existing operator account. Public
  registration always creates non-admin accounts.
- `/family/invitations` returns a one-time raw token only on creation. Share it
  out of band; email delivery is not configured. Acceptance and rejection
  require a signed-in account whose email matches the invitation. Shared reads
  check accepted link plus a granted permission on every request.
- `/care/routines`, `/care/wellness`, and `/care/events` store user-owned
  routines, non-diagnostic check-ins, and user-recorded completion events.
  Completion events are not notification-delivery receipts.
- Migration `0008_assistance_requests` adds user-owned assistance requests and
  `0009_service_translations` adds locale-specific service and category text;
  neither migration seeds records.

## Remaining limitations

- Speech-to-text and backend text-to-speech. Read-aloud uses the browser
  speech-synthesis API on web and `expo-speech` on mobile.
- The Web admin screen uses a JSON editor and does not yet render a translated
  preview before publish.
- Mobile routine completion, wellness and care history are account-backed.
  OS-level notification delivery still cannot be confirmed by the backend.
- Family invitation delivery is out-of-band. There is no transactional email
  provider configured.
- Guest IP limiting remains process-local; authenticated request counts are
  shared through the database.
- Local reminders use the device's current timezone and OS scheduler. Delivery
  cannot be confirmed, and timezone changes or OS battery policies can affect
  timing.
- Email verification, password recovery/change and account deletion are not
  implemented. No email provider is configured.
- Login and guest AI rate limits are process-local and do not coordinate across
  multiple backend workers.
