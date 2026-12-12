# Web (React + TypeScript + Vite)

Web application for Elderly Companion. This milestone delivers the official
**Teal & Sage** redesign, all six product modules and a Digital Learning
**Practice Zone** with six fictional simulations.

The account, Care, Family, Learning, Practice Zone and Digital Services screens use the FastAPI backend where supported. Family data and assistance requests are consent-filtered by server authorization. `/forgot-password` remains a preview because email delivery is not configured. The AI Companion sends typed questions to the backend; provider credentials remain server-side.

## Requirements

- Node.js 20.19+ (tested with Node.js 26.13.0)
- npm 10+ (tested with npm 11.20.0)

## Setup

```sh
cd web
npm install
cp .env.example .env
npm run dev
```

The development server runs at `http://localhost:5173`. Vite proxies `/api`
requests to FastAPI at `http://127.0.0.1:8010`, so browser requests stay
same-origin and do not depend on CORS or `localhost` resolving to IPv4. The
Preview server on port 4173 uses the same proxy.

The backend must be running on port 8010 and its configured database must be
available for account registration and other API features. The AI Companion
also needs `AI_API_KEY`. Leave `VITE_API_BASE_URL` blank for local development
to use the Vite proxy. Set it to the API origin when the deployed web host does
not proxy `/api`; that origin must be included in the backend's explicit
`CORS_ORIGINS` list.

## Scripts

| Command             | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Start the Vite development server              |
| `npm run build`     | Type-check, then build to `dist/`              |
| `npm run preview`   | Serve the production build locally             |
| `npm run lint`      | Run ESLint over the whole project              |
| `npm test`          | Run Vitest in watch mode                       |
| `npm run test:run`  | Run the test suite once (CI mode)              |
| `npm run typecheck` | Run `tsc --noEmit` only                        |

## Environment configuration

| Variable            | Default                 | Purpose                          |
| ------------------- | ----------------------- | -------------------------------- |
| `VITE_API_BASE_URL` | blank (same-origin) | Optional API origin; blank uses the Vite `/api` proxy locally |

Only public values belong here. Vite inlines `VITE_*` variables into the client
bundle, so never put credentials in this file. AI, speech and database
credentials stay on the backend.

`.env` is ignored by Git; `.env.example` is committed.

## Structure

```text
web/
├── src/
│   ├── components/
│   │   ├── common/              # SkipLink
│   │   ├── layout/              # AppLayout, Header, Footer, Container,
│   │   │                        #   LanguageSelect, AccountEntry, navigation
│   │   └── ui/                  # Button, Card, SectionCard, PageHeader,
│   │                            #   TextField, OptionGroup, FormNotice, Badge,
│   │                            #   ProgressBar, Logo, Avatar, icons
│   ├── context/                 # Language and accessibility providers
│   ├── features/
│   │   ├── account/             # Account types, validation, useAccount
│   │   └── practice/            # Simulation tasks, runner, progress hook,
│   │                            #   PracticeZone and SimulationRunner
│   ├── hooks/                   # usePersistentState, usePageTitle, useTranslation
│   ├── i18n/                    # en / hi / kn dictionaries and translate()
│   ├── pages/                   # One component per route
│   ├── services/api/            # Environment-based API config and typed fetch wrapper
│   ├── services/ai.ts           # AI chat request and error mapping
│   ├── styles/                  # Tailwind entry, Teal & Sage tokens, cn() helper
│   ├── test/                    # Vitest setup, render helper and test suites
│   ├── types/                   # Shared types and Vite env typings
│   ├── App.tsx
│   └── main.tsx
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── .env.example
```

## Routes

| Path               | Page                     | Status                              |
| ------------------ | ------------------------ | ----------------------------------- |
| `/`                | Dashboard                | Implemented                         |
| `/ai-companion`    | AI Companion             | Implemented (backend AI chat)       |
| `/learning`        | Digital Learning + Practice Zone | Implemented                |
| `/care`            | Elderly Care             | Implemented (backend CRUD + local wellness)|
| `/services`        | Digital Services         | Implemented (verified links)        |
| `/family`          | Family Companion         | Implemented (backend contacts, permissions, invites)|
| `/settings`        | Settings                 | Implemented (synced when signed in) |
| `/profile`         | Profile and account      | Implemented (backend profile + DOB/age) |
| `/signin`          | Sign in                  | Implemented (backend JWT auth)      |
| `/register`        | Create account           | Implemented (backend registration)  |
| `/forgot-password` | Forgot password          | Preview only, not connected         |
| `*`                | Not found                | Implemented                         |

`/learning` has three tabs: **Learn**, **Practice Zone** and **My Progress**.
The dashboard's Practice Zone card deep-links to `/learning?tab=practice`.

## Practice Zone

Six data-driven simulations live in `src/features/practice/`:

1. Railway ticket booking
2. UPI payment
3. Document upload
4. WhatsApp messages
5. Email and attachments
6. Government application form

Each task supports three modes — **Learn** (explained + highlighted),
**Practise** (optional hints, forgiving feedback) and **Independent** (no
instructions, completion summary listing missed steps). Every screen states
"Practice Mode" and that nothing is booked, paid, uploaded, sent or submitted.

Only task status and a timestamp are written to `localStorage`
(`ec.practice.progress`). Typed sample values live in component state and are
never persisted. There are no coins, points, streaks or leaderboards.

## AI Companion

`/ai-companion` is a working chat screen backed by `POST /api/v1/ai/chat`:

- Typed questions are sent with the selected language (`en`, `hi`, `kn`) and the
  previous turns, so the assistant can follow the session. The `conversation_id`
  returned by the backend is reused for the next message.
- The conversation lives in React state only: refreshing or clearing the page
  discards it. Nothing is written to `localStorage`, and the backend does not
  store message content.
- While waiting, an aria-live status says an answer is being written and the Send
  button is disabled. Enter sends the question as well as the button.
- Failures show a translated message with a **Try again** button: network error,
  rate limit (429), AI not configured (503), timeout (504), provider error (502)
  and invalid/oversized input. The question stays visible so it can be retried.
- **Clear conversation** empties the transcript and starts a new conversation id.
- **Read aloud** uses the browser's `speechSynthesis` API and is only shown when
  the browser supports it. The voice depends on the device; a failure is
  reported instead of pretending audio played.
- The microphone button is still an honest preview: clicking it explains that
  no microphone is opened and no audio is recorded. Typed chat works without a
  microphone.
- A visible notice states the assistant can make mistakes and warns against
  sharing OTPs, UPI PINs or bank passwords; server-side safety screening replaces
  unsafe replies.

Running it locally requires the backend on the configured base URL with
`AI_API_KEY` set. Without a key the screen shows "the AI helper is not switched
on yet" — it never returns a fake answer.

## Account and profile

The account area connects to `/api/v1/auth/*` and `/api/v1/profile/*` via
`src/features/account/`:

- `AccountProvider` restores stored tokens (`sessionStorage` by default, or
  `localStorage` when "Remember me" is checked), refreshes expired access tokens
  once with the refresh token, and loads the user's profile and preferences.
- `/register` validates name, email, password (8+ chars, letter + digit) and
  privacy consent, registers the account and signs in.
- `/signin` exchanges email and password for JWT tokens and navigates to
  `/profile`.
- `/profile` displays full name, email, preferred language, date of birth,
  computed age (derived on the backend from date of birth), gender and phone,
  with inline editing (`PATCH /api/v1/profile`) and Sign out.
- `/forgot-password` remains an honest preview (no email is sent).

| Stored key         | Purpose                             |
| ------------------ | ----------------------------------- |
| `ec.web.language`  | Selected language (`en`, `hi`, `kn`)|
| `ec.web.text-size` | `normal` or `large`                 |
| `ec.web.contrast`  | `standard` or `high`                |
| `ec.practice.progress` | Practice task status and timestamps only |

No password, token or personal record is stored in the browser.

## Design system

- Official **Teal & Sage** tokens in `src/styles/index.css` define surfaces, ink,
  borders, primary teal, deep teal and sage accents. High contrast overrides the
  same tokens on `html[data-contrast="high"]`.
- `Button`/`ButtonLink` share one visual language with primary and secondary
  variants; `Card`/`SectionCard`, `PageHeader`, `Badge` and `ProgressBar` keep
  module screens consistent.
- Form primitives (`TextField`, `OptionGroup`, `FormNotice`) keep labelling,
  error wiring and spacing consistent.
- `icons.tsx` holds the small decorative line-icon set, so no emoji is used as a
  functional icon.
- Layouts use a single `Container` with generous vertical rhythm and
  `sm`/`lg` breakpoints, verified from 320px upwards.

## Accessibility foundation

- 18px base font size, raised to 20px by the Large text setting.
- Minimum 56px tall buttons; navigation links are at least 48px.
- One global `:focus-visible` style for links, buttons and inputs.
- Skip link to `#main-content`; focus moves to the main area after navigation.
- Semantic `header`, `nav`, `main`, `footer` and one `h1` per page.
- Native radio inputs for settings, so arrow-key navigation works.
- High-contrast palette switched through CSS custom properties.
- Real text labels only; the logo is decorative and hidden from assistive
  technology.
- The header's mobile menu is a real disclosure button (`aria-expanded`,
  `aria-controls`), closes on `Escape` and returns focus to the button.
- Forms are `noValidate` with typed inline errors, one `role="alert"` error
  summary, `aria-invalid` and `aria-describedby` on each field, and
  `role="status"` for notices.
- Practice progress bars expose `role="progressbar"` with an accessible value.
- Status is never communicated by colour alone.

## Localisation

English, Hindi and Kannada dictionaries live in `src/i18n/locales/`. The
English dictionary defines the key set, and the other locales are typed against
it, so a missing key fails the type check.

All screens, including the Practice Zone, validation messages and account
previews, are translated in all three languages. Translations are initial drafts
and need native-speaker review before release. The browser tab title and
`<html lang>` follow the selected language.

## Testing and code quality

- **Runner:** Vitest 5.1.2 with the jsdom environment, configured through the
  `test` block in `vite.config.ts`. `src/test/setup.ts` loads
  `@testing-library/jest-dom`, cleans up the DOM and resets preferences after
  every test.
- **Helpers:** `src/test/utils.tsx` renders the whole app (providers, layout and
  routes) at a given path with `MemoryRouter`, mirroring `main.tsx`.
- **Suites (7 files, 107 tests):** `app.test.tsx`, `account.test.tsx`,
  `accessibility.test.tsx`, `modules.test.tsx`, `practice.test.tsx`,
  `ai.test.tsx` and `i18n.test.ts`.
- **AI tests** mock `fetch`: success, loading, keyboard submit, session
  continuation, language, retry after failure, rate limit, not-configured,
  network failure, timeout, clear and empty-input behaviour. No network request
  is made.
- **Linting:** ESLint flat config (`eslint.config.js`) with `@eslint/js`,
  `typescript-eslint`, `eslint-plugin-react`, the classic React Hooks rules and
  `eslint-plugin-react-refresh`.
- **Quality gate:** `npm run lint && npm run test:run && npm run typecheck && npm run build`.

ESLint is pinned to version 9 because `eslint-plugin-react` does not yet accept
ESLint 10. Only `rules-of-hooks` and `exhaustive-deps` are enabled.

## API configuration

`src/services/api/config.ts` reads `VITE_API_BASE_URL`, validates it and exposes
`apiConfig` and `apiV1BaseUrl`. `client.ts` provides an `apiFetch<T>()` wrapper
with a timeout and a typed `ApiError`.

`src/services/ai.ts` calls the AI endpoint and maps error codes to translation
keys. The backend health endpoints are `GET /health` and `GET /api/v1/health`.
Authentication endpoints include `/api/v1/auth/register`, `/login`, `/me`,
`/refresh` and `/logout`; access tokens are checked against live server sessions.

## Known limitations

- AI Companion voice input is not implemented: the microphone button is an
  honest preview. Read-aloud depends on the browser's speech-synthesis support.
- Guest AI requests use process-local IP limiting and ephemeral history;
  authenticated conversations and quotas are persisted by the backend.
- Password recovery remains a preview because no email provider is configured.
- Practice simulation status remains device-local; learning lesson progress is
  backend-backed for signed-in users.
- Tests cover behaviour through the DOM, not visual layout; there is no
  end-to-end or visual-regression suite yet.
- Translations need review by native Hindi and Kannada speakers.
- The production build may warn about a JavaScript chunk larger than 500 kB.
- Client-side routing requires a server rewrite to `index.html` when deployed.
