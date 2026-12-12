# Backend (FastAPI)

Backend for the Elderly Companion platform. Implemented so far:

- Environment-based configuration, CORS, versioned routing and centralized
  error handling.
- Health endpoints.
- PostgreSQL/SQLite persistence through SQLAlchemy 2.x and Alembic.
- User accounts with Argon2id password hashing, refresh rotation, session-bound
  access tokens, server-side logout and per-IP/email login throttling.
- User-owned Learning, Care, Family, Digital Services, accessibility and
  authenticated AI conversation endpoints with consent checks where relevant.
- AI Companion chat through any OpenAI-compatible LLM provider, with bounded
  conversation context, safety screening, per-client rate limiting and safe
  error mapping. The provider key stays on the server.

Speech-to-text, email verification and password recovery are not implemented.
Mobile read-aloud uses device text-to-speech; no speech provider is called.

## Requirements

- Python 3.11+ (tested with Python 3.15.2)
- pip
- PostgreSQL 14+ for a real deployment. PostgreSQL is **not** required to run
  the automated tests.

## Setup

```sh
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

If PowerShell blocks activation, either run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first, or call the
virtual environment interpreter directly, for example
`.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload`.

## Environment configuration

Configuration is read from the process environment and, when present, from
`backend/.env`. Copy the example file to get started:

```sh
cp .env.example .env
```

`.env` is ignored by Git. Never commit real secrets.

| Variable                       | Default                                         | Purpose                              |
| ------------------------------ | ----------------------------------------------- | ------------------------------------ |
| `APP_NAME`                     | `Elderly Companion API`                         | Service name shown in docs/responses |
| `APP_VERSION`                  | `0.1.0`                                         | Reported application version         |
| `APP_ENV`                      | `development`                                   | `development`, `staging`, `production`, `test` |
| `DEBUG`                        | `false`                                         | FastAPI debug mode                   |
| `API_V1_PREFIX`                | `/api/v1`                                       | Versioned API prefix                 |
| `CORS_ORIGINS`                 | local Vite and Expo web origins                 | Comma-separated allowed browser origins |
| `DATABASE_URL`                 | `postgresql+psycopg://localhost:5432/elderly_companion` | SQLAlchemy connection URL |
| `DATABASE_ECHO`                | `false`                                         | Log every SQL statement (local debugging) |
| `JWT_SECRET_KEY`               | empty                                           | Token signing secret; required outside development/test |
| `JWT_ALGORITHM`                | `HS256`                                         | JWT signing algorithm                |
| `JWT_ISSUER`                   | `elderly-companion`                             | `iss` claim written and verified     |
| `ACCESS_TOKEN_EXPIRE_MINUTES`  | `30`                                            | Access token lifetime (must be > 0)  |
| `REFRESH_TOKEN_EXPIRE_MINUTES` | `10080`                                         | Refresh token lifetime (7 days)      |
| `AI_PROVIDER`                  | `openai`                                        | AI provider id (`openai` / `openai_compatible`) |
| `AI_MODEL`                     | `gpt-4o-mini`                                   | Model name sent to the provider      |
| `AI_API_KEY`                   | empty                                           | Provider key; **required** for `/ai/chat` |
| `AI_BASE_URL`                  | `https://api.openai.com/v1`                     | Any OpenAI-compatible `/chat/completions` endpoint |
| `AI_TIMEOUT_SECONDS`           | `20`                                            | Provider request timeout (1-120 s)   |
| `AI_MAX_OUTPUT_TOKENS`         | `600`                                           | Maximum tokens in one answer         |
| `AI_TEMPERATURE`               | `0.4`                                           | Sampling temperature (0-2)           |
| `AI_MAX_MESSAGE_CHARS`         | `1000`                                          | Longest accepted user message        |
| `AI_MAX_HISTORY_MESSAGES`      | `12`                                            | Previous turns forwarded for context |
| `AI_RATE_LIMIT_REQUESTS`       | `20`                                            | Chat requests allowed per client per window |
| `AI_RATE_LIMIT_WINDOW_SECONDS` | `60`                                            | Rate-limit window length             |

The default `DATABASE_URL` contains no username or password; add credentials
only in your local `.env`. Plain `postgres://` and `postgresql://` URLs are
normalised to the psycopg 3 driver automatically.

For a local PostgreSQL 17 server, set `DATABASE_URL` in `backend/.env` to
`postgresql+psycopg://<user>:<password>@127.0.0.1:5432/elderly_companion`.
Replace the placeholders with the PostgreSQL role and password configured in
pgAdmin; URL-encode reserved characters in the password. Keep this value out of
source control and frontend configuration.

### JWT secret handling

- `development` and `test`: if `JWT_SECRET_KEY` is empty, a clearly labelled
  development-only placeholder is used. Local work is never blocked, and the
  placeholder is never valid in a real deployment.
- `staging` and `production`: `Settings.jwt_secret()` raises `RuntimeError`
  when the secret is missing or equal to the development placeholder. Generate
  one with:

  ```sh
  python -c "import secrets; print(secrets.token_urlsafe(48))"
  ```

## Database and migrations

The application never connects to a database at import or startup time; the
engine is created lazily on first use. Health endpoints therefore keep working
when PostgreSQL is stopped.

Alembic reads `DATABASE_URL` from the same settings object as the app, so there
is no second place to configure the connection.

```sh
# Apply all migrations
.\.venv\Scripts\python.exe -m alembic upgrade head

# Render the SQL only - no database server required
.\.venv\Scripts\python.exe -m alembic upgrade head --sql

# Create a new migration after changing app/models/
.\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "message"
```

`migrations/versions/0001_create_users.py` creates the `users` table with a
UUID primary key, a unique index on `email`, an index on `is_active` and
timezone-aware timestamp columns.

> **SQLite vs PostgreSQL:** SQLite is supported so tests and local demos can
> run without a server, but the project target is PostgreSQL. The migration
> SQL is validated with `alembic upgrade head --sql`; the test suite exercises
> the models on in-memory SQLite, **not** against PostgreSQL.

## Authentication endpoints

All responses use JSON. Protected routes expect
`Authorization: Bearer <access token>`.

| Method | Path                    | Status | Description                               |
| ------ | ----------------------- | ------ | ----------------------------------------- |
| POST   | `/api/v1/auth/register` | 201    | Create an account, returns the public user |
| POST   | `/api/v1/auth/login`    | 200    | Email + password -> token pair             |
| GET    | `/api/v1/auth/me`       | 200    | Current user profile (protected)           |
| POST   | `/api/v1/auth/refresh`  | 200    | Rotate the refresh token in the same session |
| POST   | `/api/v1/auth/logout`   | 204    | Revoke the server-side session              |

Example:

```sh
curl -X POST http://127.0.0.1:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Kamala Devi","email":"kamala@example.com","password":"Namaskara1","preferred_language":"kn"}'
```

```json
{
  "id": "0f6d5b8e-...",
  "full_name": "Kamala Devi",
  "email": "kamala@example.com",
  "preferred_language": "kn",
  "is_active": true,
  "created_at": "2026-12-12T09:15:00Z",
  "updated_at": "2026-12-12T09:15:00Z"
}
```

`POST /register` returns the user only (no tokens); the client signs in with
`POST /login`, which keeps credential checking and token issuance in one
place. The response never contains the password or its hash.

Login returns:

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 1800
}
```

`POST /refresh` accepts `{"refresh_token": "..."}` (the short `{"token": "..."}`
alias is also accepted). Access and refresh tokens are typed, and a token of
the wrong type is rejected with 401 `invalid_token`.

Access tokens include the persisted session id. Protected requests check that
the session is live, so logout revokes access immediately. Login failures are
limited by `AUTH_LOGIN_RATE_LIMIT_ATTEMPTS` and
`AUTH_LOGIN_RATE_LIMIT_WINDOW_SECONDS` (defaults 10 per 60 seconds), keyed by
client IP and normalized email. This limiter is process-local.

### Auth error codes

| Status | Code                     | When                                        |
| ------ | ------------------------ | ------------------------------------------- |
| 401    | `missing_token`          | No `Authorization: Bearer` header           |
| 401    | `invalid_token`          | Malformed, tampered, wrong-type or unknown-user token |
| 401    | `expired_token`          | Token past its `exp` claim                  |
| 401    | `invalid_credentials`    | Unknown email **or** wrong password (identical response) |
| 403    | `inactive_account`       | Valid credentials/token for a deactivated account |
| 409    | `email_already_registered` | Email already exists (comparison is case-insensitive) |
| 422    | `validation_error`       | Request body failed validation              |

Inactive accounts are treated consistently: login and every protected request
return 403 `inactive_account`.

## AI Companion chat

`POST /api/v1/ai/chat` proxies one conversation turn to an LLM and returns the
answer. The provider API key is read only from the backend environment; it is
never returned by the API and never shipped to `web/` or `mobile/`.

### Provider setup

The integration targets the OpenAI `POST /chat/completions` contract, so the
provider can be swapped with configuration alone:

| Provider   | `AI_PROVIDER`        | `AI_BASE_URL`                     | Example `AI_MODEL`     |
| ---------- | -------------------- | --------------------------------- | ---------------------- |
| OpenAI     | `openai`             | `https://api.openai.com/v1`       | `gpt-4o-mini`          |
| Groq       | `openai_compatible`  | `https://api.groq.com/openai/v1`  | `llama-3.3-70b-versatile` |
| OpenRouter | `openai_compatible`  | `https://openrouter.ai/api/v1`    | a model id from its catalogue |
| Local      | `openai_compatible`  | `http://127.0.0.1:11434/v1`       | your local model name  |

Without `AI_API_KEY`, every chat request answers `503 ai_not_configured`. No
reply is fabricated and the rest of the API keeps working.

### Request and response

```sh
curl -X POST http://127.0.0.1:8010/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "How do I send a photo on WhatsApp?",
    "language": "en",
    "conversation_id": "session-12345678",
    "history": [
      {"role": "user", "content": "I want to learn WhatsApp."},
      {"role": "assistant", "content": "Tap the green WhatsApp icon."}
    ]
  }'
```

```json
{
  "reply": "1. Open WhatsApp...",
  "conversation_id": "session-12345678",
  "language": "en",
  "provider": "openai",
  "model": "gpt-4o-mini",
  "created_at": "2026-12-12T09:15:00Z",
  "safety_notice": null,
  "usage": {"prompt_tokens": 180, "completion_tokens": 120}
}
```

- `language` is `en`, `hi` or `kn` and selects the system prompt and the safe
  fallback language.
- `history` is optional, limited to 50 items, 1000 characters each (absolute
  cap) and `AI_MAX_HISTORY_MESSAGES` turns (the most recent are kept). The
  service also stops at an 8,000-character context budget.
- `conversation_id` is echoed when supplied, otherwise a new id is generated.
  The backend does **not** store conversation content. Clients resend the
  bounded history they want the assistant to see.
- Unknown fields are rejected (`extra="forbid"`), so a client cannot smuggle a
  `system` turn or an `api_key` field into the request.

### Error codes

| Status | Code                      | Meaning                                   |
| ------ | ------------------------- | ----------------------------------------- |
| 422    | `validation_error`        | Invalid JSON, language, history or sizes  |
| 422    | `empty_message`           | Message is blank after trimming           |
| 422    | `message_too_long`        | Longer than `AI_MAX_MESSAGE_CHARS`        |
| 429    | `rate_limited`            | `AI_RATE_LIMIT_REQUESTS` exceeded; includes `Retry-After` |
| 502    | `ai_provider_error`       | Provider unreachable, rejected or unusable |
| 503    | `ai_not_configured`       | No `AI_API_KEY` on the server             |
| 503    | `ai_provider_unsupported` | `AI_PROVIDER` is not recognised           |
| 504    | `ai_timeout`              | Provider exceeded `AI_TIMEOUT_SECONDS`    |

### Safety and privacy

- A strict system prompt sets language, brevity, step-by-step guidance and the
  behaviours below. It is backed by a deterministic screen (`app/ai/safety.py`)
  that replaces a whole reply with a fixed safe message when it finds a request
  for secrets, a claim that a payment/booking/upload completed, or a medical
  diagnosis/prescription. The replacement reason is logged as a code only.
- The assistant is told never to request OTPs, UPI PINs, bank passwords, card
  numbers or CVVs; never to claim an external action happened; never to invent
  government procedures or links; never to diagnose or prescribe; and to direct
  emergencies to 112.
- Requests and replies are not written to logs. Only provider name, model,
  language, history length and safety flags are logged.
- No tool calling, code execution or database access is exposed to the model.
- The endpoint is currently public (accounts are not yet wired into the web and
  mobile clients) and relies on IP-based rate limiting. The limiter is an
  in-process dictionary: with multiple workers or instances each process keeps
  its own counters. Before production, use a shared store (for example Redis)
  and ensure the reverse proxy forwards the real client address.

### Tests and mock vs real providers

`tests/test_ai.py` and `tests/test_ai_provider.py` replace the provider and the
HTTP client with in-process fakes. They cover valid requests, empty/oversized
input, invalid language/history/unknown fields, context trimming, all three
languages, safety replacement, timeout, provider failure, missing key,
unsupported provider and rate limiting. **No paid or network request is made.**
A live provider has not been verified as part of this test suite; run one manual
request with your own key to confirm your provider/model choice.

## Running the development server

```sh
uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000` by default. The web app expects
`http://localhost:8010` unless `VITE_API_BASE_URL` is set; mobile expects
`EXPO_PUBLIC_API_BASE_URL` or the Expo host on port 8010. Start uvicorn on the
matching port when using those defaults, for example
`uvicorn app.main:app --reload --port 8010`.

## Endpoints

| Method | Path                     | Description                                   |
| ------ | ------------------------ | --------------------------------------------- |
| GET    | `/health`                | Unversioned liveness probe                    |
| GET    | `/api/v1/health`         | Versioned liveness probe                      |
| POST   | `/api/v1/auth/register`  | Create an account                             |
| POST   | `/api/v1/auth/login`     | Sign in                                       |
| GET    | `/api/v1/auth/me`        | Current user (bearer token)                   |
| POST   | `/api/v1/auth/refresh`   | Exchange a refresh token                      |
| POST   | `/api/v1/ai/chat`        | Ask the AI Companion (public, rate limited)   |
| GET    | `/docs`                  | Swagger UI (includes an Authorize button)     |
| GET    | `/redoc`                 | ReDoc                                         |
| GET    | `/openapi.json`          | OpenAPI schema                                |

Health response:

```json
{
  "status": "ok",
  "service": "Elderly Companion API",
  "version": "0.1.0",
  "environment": "development"
}
```

## Error format

Every handled error uses one envelope:

```json
{
  "error": {
    "code": "http_error",
    "message": "Not Found",
    "details": null
  }
}
```

- `validation_error` (422) includes field-level details.
- `internal_error` (500) never exposes internal exception text.
- Authentication errors never reveal whether an email address exists.

## Tests

```sh
# With the virtual environment active
pytest

# Or directly
.\.venv\Scripts\python.exe -m pytest
```

Tests use FastAPI's `TestClient` (via `httpx2`) and cover:

- both health endpoints, the error envelope, CORS and OpenAPI availability;
- registration, duplicate/invalid/weak input handling, login, `/me`,
  refresh, token-type confusion, expired tokens and inactive accounts;
- password hashing (one-way, salted, malformed hashes handled safely) and JWT
  claim/issuer/secret handling;
- AI chat with a fake provider: request validation, all languages, context
  trimming, safety replacement, provider timeout/failure, missing key,
  unsupported provider and rate limiting, plus the OpenAI-compatible adapter's
  response/error mapping with a fake HTTP client.

Each test gets a **fresh in-memory SQLite database** (`StaticPool`) through a
`get_db` dependency override, so test state never leaks between functions and
no PostgreSQL server is needed. These tests validate the SQLAlchemy models and
API behaviour; they are not a PostgreSQL integration test suite. AI tests never
call a real provider.

## Layout

```text
backend/
├── alembic.ini                     # Alembic config (URL comes from settings)
├── app/
│   ├── main.py                     # create_app(), CORS, router registration
│   ├── api/
│   │   ├── deps.py                 # get_current_user, AI provider/limiter deps
│   │   ├── health.py               # GET /health
│   │   └── v1/
│   │       ├── router.py           # /api/v1 aggregation
│   │       └── endpoints/
│   │           ├── health.py       # GET /api/v1/health
│   │           ├── auth.py         # /api/v1/auth/*
│   │           └── ai.py           # POST /api/v1/ai/chat
│   ├── core/
│   │   ├── config.py               # Pydantic settings + secret handling
│   │   ├── exceptions.py           # AppError + centralized handlers
│   │   └── security.py             # Argon2 hashing, JWT create/decode
│   ├── db/
│   │   ├── base.py                 # Declarative Base
│   │   └── session.py              # Lazy engine, get_db, dispose_engine
│   ├── models/user.py              # User model
│   ├── repositories/user.py        # User queries and transactions
│   ├── schemas/
│   │   ├── ai.py                   # ChatRequest / ChatResponse
│   │   ├── auth.py
│   │   ├── health.py
│   │   └── error.py
│   ├── services/
│   │   ├── ai.py                   # Chat orchestration and error mapping
│   │   ├── auth.py                 # Registration/login/refresh logic
│   │   └── health.py
│   ├── ai/                         # Provider-neutral AI integration
│   │   ├── provider.py             # ChatMessage, protocol, error types
│   │   ├── openai_compatible.py    # Async OpenAI-compatible HTTP client
│   │   ├── factory.py              # Provider selection from settings
│   │   ├── prompts.py              # EN/HI/KN system instructions
│   │   ├── context.py              # Bounded history assembly
│   │   ├── safety.py               # Reply screening + safe fallbacks
│   │   └── rate_limit.py           # In-process sliding-window limiter
│   └── middleware/                 # Future middleware
├── migrations/
│   ├── env.py                      # Reads DATABASE_URL from app settings
│   ├── script.py.mako
│   └── versions/0001_create_users.py
├── tests/
│   ├── conftest.py                 # SQLite fixtures + get_db override
│   ├── test_ai.py
│   ├── test_ai_provider.py
│   ├── test_auth.py
│   ├── test_health.py
│   └── test_security.py
├── requirements.txt
└── .env.example
```

Route handlers stay thin: they resolve dependencies, call a service and return
a Pydantic schema. Repositories own SQLAlchemy queries and transaction
boundaries; services own business rules. AI providers sit behind
`ChatProvider`, so swapping providers never changes the endpoint or schemas.

## Limitations

- The automated suite uses SQLite; PostgreSQL 17 is available locally, but the
  backend connection has not yet been verified.
- Login throttling is process-local, so shared rate limiting across backend
  workers is not configured. Auth-session revocation is persisted in the
  database.
- No email verification, password recovery/change, account deletion or
  multi-factor authentication.
- Guest AI chat uses an in-process IP limiter that does not coordinate across
  workers. Authenticated turns and usage counts persist in the database.
- Speech-to-text is not implemented. The web uses the browser speech-synthesis
  API and mobile uses `expo-speech` for read-aloud only, and availability varies
  by device/browser. Provider keys and TTS/STT services are not configured.
- No structured logging or production server configuration.
- Development CORS origins are intentionally local only.
