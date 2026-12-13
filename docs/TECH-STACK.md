# Technology Stack

## Implemented stack

### Mobile

| Technology                     | Version / purpose                              |
| ------------------------------ | ---------------------------------------------- |
| React Native                   | 0.88.1                                         |
| Expo                           | SDK 58 (~58.0.25)                              |
| TypeScript                     | ~6.0.3, strict                                 |
| Expo Router                    | ~58.0.31, file-based navigation                |
| React                          | 19.3.0                                         |
| i18next / react-i18next        | ^25.6 / ^16.3, EN/HI/KN                        |
| AsyncStorage                   | 2.2.0, local preferences and practice status   |
| Expo Notifications             | ~58.1.9, local medicine/appointment reminders  |
| expo-speech                    | ~58.0.4, device text-to-speech                 |
| expo-constants                 | ~58.0.16, Expo host for the development backend URL |
| expo-intent-launcher / Linking | Opening official external services             |
| react-native-safe-area-context | Safe-area handling                             |

### Web

| Technology              | Version / purpose                          |
| ----------------------- | ------------------------------------------ |
| React                   | 19.x                                       |
| TypeScript              | 5.9, strict                                |
| Vite                    | 7.x                                        |
| Tailwind CSS            | 4.x, custom Teal & Sage theme              |
| React Router            | 7.x                                        |
| Vitest                  | 5.1.2                                      |
| Testing Library / jsdom | RTL 16.3.3, jest-dom 8.0.0, user-event 14.6.15 |
| ESLint                  | 9.39.5, classic React hooks rules only     |
| Web SpeechSynthesis     | Read-aloud of AI answers where the browser supports it |

### Backend

| Technology        | Version / purpose                                   |
| ----------------- | --------------------------------------------------- |
| Python            | 3.15 (local `.venv`)                                |
| FastAPI           | 0.167.0                                             |
| Uvicorn           | 0.56.0                                              |
| Pydantic Settings | 2.16.4                                              |
| SQLAlchemy        | 2.1.10, synchronous ORM                             |
| Alembic           | 1.20.1, migrations                                  |
| psycopg           | 3.3.10 (`psycopg[binary]`, PostgreSQL driver)       |
| PyJWT             | 2.15.1                                              |
| pwdlib[argon2]    | 0.4.2, Argon2id password hashing                    |
| email-validator   | 2.4.0, `EmailStr` validation                        |
| httpx2            | 2.18.1, async AI provider client and test transport |
| pytest            | 9.2.0, isolated API tests                           |

### AI provider

| Item                | Details                                                   |
| ------------------- | --------------------------------------------------------- |
| Integration         | Backend-only proxy to any OpenAI-compatible `POST /chat/completions` API |
| Configuration       | `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_BASE_URL`, timeouts, token/context and rate limits |
| Compatible services | OpenAI, Google Gemini (OpenAI-compatible endpoint), Groq, OpenRouter, local OpenAI-compatible servers (e.g. Ollama) |
| Client SDKs         | None in web or mobile; they call `POST /api/v1/ai/chat` only |
| Speech              | Browser `speechSynthesis` (web) and `expo-speech` (mobile) for read-aloud; no STT provider |

No provider SDK is pinned: the adapter uses `httpx2` directly, so changing
provider or model needs configuration rather than a dependency change. Tests
replace the provider and HTTP client with fakes, so no paid calls are made.

### Database

- PostgreSQL is the target database (`postgresql+psycopg://`).
- SQLAlchemy 2.x typed models, a reusable session factory and dependency-based
  session handling.
- Alembic owns schema changes; the initial migration creates `users`.
- Automated tests use in-memory SQLite. PostgreSQL 17 is installed and
  responding locally, but the backend connection and migrations have not yet
  been verified against it.

## Deferred stack

The following are planned but **not implemented**:

- Speech-to-text and server-side text-to-speech providers.
- Server-side conversation storage, memory or summarisation.
- Server-side notifications for family members.
- Redis/cache, background workers or a token denylist.
- Mobile automated test runner.
- Production hosting and CI/CD.

## Constraints

- No secrets in frontend code or source control.
- No direct database access from mobile or web; only backend APIs.
- No unnecessary dependencies. Major framework upgrades require a migration plan.
- External services are opened through official links only.
