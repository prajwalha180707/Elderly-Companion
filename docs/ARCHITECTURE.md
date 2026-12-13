# Architecture

## Repository structure

```text
elderly-companion/
├── mobile/                  # Expo / React Native app (Android-first)
│   ├── app/                 # Expo Router screens and layouts
│   └── src/
│       ├── components/      # Screen, AppText, BigButton, GuidedSteps...
│       ├── context/         # SettingsProvider (language, text size, contrast)
│       ├── i18n/            # EN/HI/KN resources
│       ├── practice/        # Practice Zone tasks, progress and runner
│       ├── services/        # AI chat client and backend URL resolution
│       └── theme/           # Teal & Sage palettes and text scaling
├── web/                     # React + Vite + Tailwind app
│   └── src/
│       ├── components/      # Layout, UI primitives and icons
│       ├── context/         # Language and accessibility providers
│       ├── features/
│       │   ├── account/     # AccountProvider, AccountContext, accountApi, tokens, validation
│       │   └── practice/    # Simulation tasks, runner and progress hook
│       ├── i18n/            # EN/HI/KN dictionaries
│       ├── pages/           # Route screens
│       ├── services/        # API config/fetch wrapper and AI chat client
│       └── styles/          # Design tokens and utilities
├── backend/                 # FastAPI application
│   ├── app/
│   │   ├── ai/              # Provider protocol, OpenAI-compatible client,
│   │   │                    #   prompts, context, safety screen, rate limiter
│   │   ├── api/             # Health and v1 routers; auth/AI dependencies
│   │   ├── core/            # Settings, errors, security
│   │   ├── db/              # Engine, session factory, Base
│   │   ├── models/          # SQLAlchemy models
│   │   ├── repositories/    # Database operations
│   │   ├── schemas/         # Pydantic request/response models
│   │   └── services/        # Auth, AI chat and health business logic
│   ├── migrations/          # Alembic environment and versions
│   └── tests/               # Isolated pytest suite (SQLite, fake AI provider)
├── docs/
└── AGENTS.md
```

## Application boundaries

- **Mobile and web** render UI, store only preferences and practice status
  locally, and call backend APIs. Neither connects to PostgreSQL or an AI
  provider directly.
- **Backend** owns authentication, validation, persistence and the AI proxy.
  Provider secrets stay server-side and are never included in responses.
- **Database** is accessed only through repositories/services using SQLAlchemy.
  The AI model has no database access.

## Web architecture

- React Router defines `/`, `/ai-companion`, `/learning`, `/care`, `/services`,
  `/family`, `/settings`, `/profile`, `/signin`, `/register`,
  `/forgot-password` and a 404 view.
- `LanguageProvider` and `AccessibilityProvider` persist language, text size,
  contrast, read-aloud, speaking speed and simple-navigation preferences.
- Tailwind 4 custom properties implement the Teal & Sage palette; high contrast
  overrides the same tokens at runtime.
- The Practice Zone lives inside `/learning` as a tab (`Learn`, `Practice Zone`,
  `My Progress`). Six task definitions are data-driven (`features/practice`), so
  the runner, labels and progress UI are shared. Only task status is written to
  `localStorage`; typed sample values live in component state and are discarded.
- Digital Learning reads its published localized catalogue from FastAPI. Lesson
  steps are derived from the existing content; step cards use explicitly
  labelled illustrations, browser read-aloud selects a matching language voice,
  and a lesson-scoped API supplies only curated official links.
- Account screens (`/signin`, `/register`, `/profile`) are connected to the
  FastAPI backend: registration, sign-in, token refresh, profile retrieval and
  editing (full name, date of birth, computed age, gender, phone, language),
  accessibility preference sync, and sign-out. `/forgot-password` remains a
  local preview because email delivery is not connected yet.
- Elderly Care (`/care`) and Family Companion (`/family`) connect to the
  authenticated backend APIs for medications, appointments, emergency contacts,
  family contacts, sharing permissions and invitations, showing empty states
  with zero sample data when signed out or before records are added.
- The AI Companion calls `src/services/ai.ts`, which posts to
  `/api/v1/ai/chat` with the selected language, bounded history and the last
  `conversation_id`. Signed-in turns are stored in user-owned conversations;
  guests remain ephemeral. The screen shows loading, translated errors with
  retry, clear and optional browser read-aloud.

## Mobile architecture

- Expo Router uses a root stack with onboarding gating and a tab group.
- `SettingsProvider` loads `ec.settings.v1` from AsyncStorage, applies the
  language to i18next and exposes language, text size, contrast and onboarding
  state.
- `useTheme` selects the normal or high-contrast palette and scales font sizes.
- Screens are composed from `Screen`, `AppText` and `BigButton`. Guided tutorials
  use `GuidedSteps`, which provides device text-to-speech and optional typed
  voice-style commands.
- Published lessons reuse the same localized catalogue as Web. Their existing
  numbered instructions become visual step cards, and device read-aloud uses
  the speech service with play, pause, resume and stop controls. Resource cards
  launch installed Android applications when possible and fall back to official
  websites; tutorial illustrations are not represented as genuine screenshots.
- The Practice Zone (`src/practice`) is embedded in the Learning screen and
  stores only task status in `ec.practice.progress.v1`.
- Family preferences and a trusted contact are stored locally in
  `ec.family.v1`; nothing is shared until the user enables a consent switch and
  no backend family API exists yet.
- `AccountProvider` restores JWT tokens from AsyncStorage, loads `/api/v1/profile`
  and `/api/v1/profile/preferences`, and powers `signin`, `register`,
  `(tabs)/profile` (view/edit profile, date of birth, computed age, sign out)
  and preference sync in `SettingsControls`.
- `src/services/api.ts` resolves the backend from `EXPO_PUBLIC_API_BASE_URL`,
  then the Expo dev host on port 8010 (for physical Android devices over LAN),
  then localhost.
- `src/services/ai.ts` uses `api.ts` for `app/(tabs)/help.tsx`; chat history
  stays in component state and answers can be read with `expo-speech`.

## Backend architecture

### Request flow

```text
Route (thin) → Service (business rules) → Repository (SQLAlchemy) → PostgreSQL
                     ↘ AppError → centralized error envelope
```

- Routes validate input with Pydantic schemas and declare response models.
- Services implement duplicate checks, login anti-enumeration, inactive-account
  rules and token issuance.
- Repositories own selects, commits, rollbacks and translate `IntegrityError`
  into `409 email_already_registered`.
- `AppError` produces `{"error":{"code","message","details"}}` for all handled
  failures, including 422 validation errors.

### Configuration

`Settings` (pydantic-settings) reads environment variables and an optional
`backend/.env`. The database URL accepts PostgreSQL or SQLite URLs. JWT secrets
are mandatory outside development/test; a clearly labelled development
placeholder is used locally. AI settings (`AI_PROVIDER`, `AI_MODEL`,
`AI_API_KEY`, `AI_BASE_URL`, timeouts, token/context limits and rate limits) use
the same settings object; `AI_API_KEY` is deliberately never returned by any
endpoint.

### AI Companion request flow

```text
POST /api/v1/ai/chat
  → Pydantic ChatRequest (message, language, conversation_id, bounded history)
  → per-IP sliding-window rate limit (in-process)
  → AIChatService: configured message limit, context assembly
  → build_system_prompt(language) + recent history + new message
  → ChatProvider.complete()  [OpenAI-compatible async HTTP client]
  → ProviderError mapped to 502/504, missing key to 503
  → deterministic safety screen (replace unsafe replies)
  → ChatResponse (reply, conversation_id, provider, model, usage)
```

- Providers implement `ChatProvider`, so OpenAI, Groq, OpenRouter or a local
  OpenAI-compatible server can be selected by configuration.
- Signed-in conversation turns and usage counts are stored in PostgreSQL under
  user ownership. Guest history and IP limits are process-local.
- Login and guest AI limiters are per-process dictionaries. Multi-worker use
  needs a shared rate-limit store.
- There is no tool calling, code execution or database access for the model;
  unsafe or unconfirmed actions are refused in the system prompt and screened
  again in `app/ai/safety.py`.

### Persistence

- `app/db/base.py`: `Base` (`DeclarativeBase`).
- `app/db/session.py`: lazy engine creation (nothing connects at import or
  startup), `StaticPool` for in-memory SQLite, `pool_pre_ping` for server
  databases, a session factory and the `get_db` dependency.
- `app/models/user.py`: UUID primary key, unique lowercase email, Argon2 hash,
  preferred language, active flag and timezone-aware timestamps.
- Alembic reads `DATABASE_URL` from settings; `alembic upgrade head --sql`
  renders PostgreSQL DDL without a server.

### Authentication

1. `POST /auth/register` validates the payload, normalises the email, hashes the
   password with Argon2id and inserts the user.
2. `POST /auth/login` verifies the password (performing a dummy verify for
   unknown emails) and returns an access/refresh JWT pair.
3. `GET /auth/me` uses a bearer dependency to decode the access token, load the
   user and reject inactive accounts.
4. `POST /auth/refresh` accepts only `type: refresh` tokens and issues a new pair.

Tokens include `sub`, `iat`, `exp`, `iss` and `type`. No logout endpoint exists
because stateless JWTs cannot be revoked without a denylist.

## Current vs planned

| Area                    | Current                                         | Planned                                  |
| ----------------------- | ----------------------------------------------- | ---------------------------------------- |
| AI Companion            | Working text chat via backend LLM proxy; EN/HI/KN, context, safety screen | Server-held history, tool actions, per-user quotas |
| Voice                   | Device TTS for read-aloud; typed chat; mic is an honest preview | STT and multilingual voice conversations |
| Practice Zone           | Six simulations, three modes, local status      | More topics and optional progress API    |
| Digital Learning        | 8 localized courses / 44 lessons, visual step guides, read-aloud, official lesson links, quizzes and owner-scoped progress | Additional authored content and certificates |
| Authentication          | Register, login, refresh, `/me`, `/profile` (web + mobile) | Email verification, reset, revocation    |
| Database                | Unified 28-table schema + Alembic migrations    | Live PostgreSQL verification and backups |
| Elderly Care            | Backend CRUD + web UI; local mobile reminders   | Mobile server sync and push notifications|
| Family Companion        | Backend contacts/permissions/invitations + web UI | Mobile sync and assistance requests    |
