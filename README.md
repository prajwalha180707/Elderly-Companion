# Elderly Companion

Elderly Companion is an AI-powered digital assistance, digital literacy and
elderly-care platform for Indian elderly citizens, with a focus on Kannada,
Hindi and English speakers.

The product follows one journey:

**Discover -> Understand -> Practise -> Access**

## Repository layout

| Path       | Purpose                                        | Status                       |
| ---------- | ---------------------------------------------- | ---------------------------- |
| `mobile/`  | React Native + Expo + TypeScript application    | Accounts, Profile, Care, Family, Practice Zone, AI chat |
| `web/`     | React + Vite + TypeScript application           | Accounts, Profile, Care, Family, AI chat  |
| `backend/` | Python + FastAPI API                            | Unified DB schema, Auth, Profile, CRUD, AI|
| `docs/`    | Product and engineering documentation           | Updated for this milestone    |

## Technology stack

- **Mobile:** React Native, Expo, TypeScript, Expo Router
- **Web:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy 2.x, Alembic
- **Database:** PostgreSQL (SQLite for isolated tests)
- **AI and voice:** LLM provider is connected through FastAPI; speech-to-text is not implemented and read-aloud uses device/browser TTS

## Current development status

**Local implementation status:** Web and Mobile include Learning, Practice Zone, Digital Services, Care, Family, AI text chat, Accounts/Profile and Accessibility. Backend migrations run through `0009_service_translations`. PostgreSQL 17 is installed and responding locally, but the backend connection has not yet been configured or verified. Email account workflows and voice input are incomplete; signed native releases and deployment are out of scope.

- Official **Teal & Sage** branding is applied across web and mobile: calm
  typography, large controls, high-contrast mode and EN/HI/KN copy. The official
  mark is an **open book with a subtle heart** (learning + companionship) as a
  web SVG and an equivalent mobile component.
- **Zero sample data:** there are no fabricated user records, doctors,
  medicines, appointments, family contacts or fake progress percentages. Empty
  states are shown until a user adds records (except clearly labelled
  simulations in Practice Zone).
- **Accounts and Profile:** Web (`/signin`, `/register`, `/profile`) and Mobile
  (`signin`, `register`, `(tabs)/profile`) connect to the FastAPI backend for
  registration, sign-in, token refresh, profile editing (full name, date of
  birth, computed age, gender, phone, preferred language) and sign-out.
  Sign-out revokes the persisted server session. `/forgot-password` remains a
  clearly labelled preview; email verification and recovery delivery are not
  implemented.
- **AI Companion:** Live text chat via `POST /api/v1/ai/chat` on both web and
  mobile. Signed-in turns and usage are persisted; guest chats are ephemeral.
  Speech-to-text voice input is not implemented; read-aloud uses device/browser TTS.
- **Elderly Care and Family Companion:** Backend CRUD and consent APIs are
  implemented and connected on both web (`/care`, `/family`) and mobile
  (`healthcare`, `family`). Mobile reminder records persist in PostgreSQL while
  the notification schedule stays on the device. Emergency calling opens the
  phone dialer without claiming to place calls.
- **Database and migrations:** Alembic migrations run from `0001` through
  `0009_service_translations`. PostgreSQL 17 is running locally and the
  `elderly_companion` database has been created; backend credentials and a live
  connection still need to be configured. Automated tests use SQLite.
- **Accessibility and Personalization:** The settings screen on web
  (`/settings`) and mobile (`(tabs)/profile` → Settings) is a card-based control
  centre with in-card headings. Language (EN/HI/KN), a **text-size slider**
  (80–150%, step 5%, default 100%, with reset), **four themes** (Teal & Sage —
  the official default — Ocean Blue, Warm Sand, Forest Green), **interface
  brightness** (50–100%, surfaces only, never a whole-screen opacity effect) and
  **Standard / High Contrast** all apply live through one centralized theme-token
  system. Values persist locally for guests and through
  `/api/v1/profile/preferences` for signed-in users, and are restored after
  login and refresh on both platforms.
- **Verification:** See the latest completion report for executed test counts.
  Mobile device/emulator checks remain required.

The mobile app includes onboarding, accessibility settings and EN/HI/KN
localisation, plus the existing Travel, Government Services, Payments and
Banking, Communication, Healthcare and Daily Needs guides. All practice and
simulation screens are fictional.

See [docs/DEVELOPMENT-ROADMAP.md](docs/DEVELOPMENT-ROADMAP.md) for the phased plan.

## Getting started (mobile)

```sh
cd mobile
npm install
npm run start
```

See `mobile/README.md` for Android/Expo details and `mobile/app.json` for the
app configuration.

## Getting started (web)

```sh
cd web
npm install
cp .env.example .env
npm run dev
```

The web app runs at `http://localhost:5173` and expects the FastAPI backend at
`http://localhost:8010`. See `web/README.md` for scripts, structure and
accessibility notes.

Before proposing a web change, run `npm run lint`, `npm run test:run` and
`npm run build` in `web/`.

## Getting started (backend)

```sh
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

See `backend/README.md` for configuration and tests.

## Documentation

- [Documentation index](docs/README.md)
- [Problem statement](docs/PROBLEM-STATEMENT.md)
- [Product requirements](docs/PRD.md)
- [Design](docs/DESIGN.md)
- [Technology stack](docs/TECH-STACK.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API documentation](docs/API-DOCUMENTATION.md)
- [Development roadmap](docs/DEVELOPMENT-ROADMAP.md)

## Security

No AI provider credentials or other secrets may be stored in the mobile or web
applications. All AI and speech provider access must go through the backend.
Environment files are ignored by Git; use the provided `.env.example` files as
templates.
