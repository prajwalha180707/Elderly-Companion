# Development Roadmap

## Status at a glance

| Phase | Focus                          | Status                                              |
| ----- | ------------------------------ | --------------------------------------------------- |
| 1     | Foundation and redesign        | Implemented; regression coverage ongoing             |
| 2     | AI Companion                   | Text chat live; signed-in conversations persisted; voice input incomplete |
| 3     | Digital Learning and Practice  | Web and Mobile catalogue/progress connected; simulations remain fictional |
| 4     | Elderly Care                   | Web and Mobile care records connected; local notifications cannot confirm delivery |
| 5     | Digital Services Hub           | Web and Mobile directory supports EN/HI/KN translated records |
| 6     | Family Companion               | Invitations, consent-filtered dashboards and assistance requests implemented |
| 7     | Security, accessibility, tests | Ongoing; local PostgreSQL connection unverified; email workflows incomplete |
| 8     | Deployment and release         | Out of scope for the current local v1.0 task            |

The milestone descriptions below preserve the original plan and may contain
historical status. The table above and current API documentation describe the
latest implementation.

## Phase 1 — Foundation and application redesign (complete)

### Milestone 1 — Repository architecture

Separate mobile, web, backend and docs applications; root documentation and
environment rules.

### Milestone 2 — FastAPI foundation

Versioned routing, CORS, environment settings, centralized error envelope,
health endpoints and pytest setup.

### Milestone 3 — Web foundation

React + Vite + Tailwind application shell, routing, account screens and
accessibility providers.

### Milestone 4 — Branding and UI/UX redesign

Official **Teal & Sage** design system applied to web and mobile. Calm
typography, large controls, simple navigation, high-contrast mode and EN/HI/KN
copy.

### Milestone 5 — Web quality

Lint, typecheck, build and 82 passing Vitest tests across six files.

## Phase 2 — AI Companion (partial)

Implemented in this milestone:

- Web AI Companion preview with conversation area, large microphone, typed
  input, language selection and listening/processing/response states.
- Mobile AI Companion preview with the same honesty rules.
- Read-aloud via device text-to-speech on mobile.
- Explicit statement that no microphone, AI provider or message delivery is
  connected.

Not implemented:

- Backend LLM integration and conversation context.
- Speech-to-text and natural multilingual spoken responses.
- Controlled internal navigation from AI suggestions.

## Phase 3 — Digital Learning, Practice and Unified Foundation (in progress)

### Milestone 1 — Unified PostgreSQL Database Foundation, Auth & Profile (complete)

- Normalized 28-table schema (`0002_unified_domain_schema`) covering all six
  modules with ownership-aware repositories and services.
- Profile and preference APIs (`/api/v1/profile`, `/api/v1/profile/preferences`)
  deriving `age` from `date_of_birth`.
- Web and Mobile real registration, sign-in, token persistence/refresh, profile
  retrieval and editing (full name, date of birth, computed age, gender, phone,
  preferred language), and sign-out.
- Zero sample data across database migrations, web, and mobile (fake course
  progress numbers removed; Practice Zone retains clearly labelled fictional
  simulations).

### Milestone 2 — Integration completion, security verification and UI refinement (complete)

- **Mobile Elderly Care** now persists to the backend. `mobile/app/healthcare.tsx`
  uses `mobile/src/services/care.ts` against `/api/v1/care/reminders` and
  `/api/v1/family/emergency-contacts` with create/read/update/delete, loading
  indicators, empty states, error handling, retry and form validation. Local
  notifications remain device-side; record data lives in PostgreSQL.
- **Mobile Family Companion** now persists to the backend. `mobile/app/family.tsx`
  uses `mobile/src/services/family.ts` against `/api/v1/family/contacts`,
  `/api/v1/family/permissions` and the append-only `/api/v1/family/consent-records`,
  with the same loading/empty/error/retry/validation behaviour.
- **Web Care and Family** integrations re-verified: real backend CRUD, ownership
  isolation, empty/loading/error states, no hardcoded sample records.
- **Official logo**: an open book with a subtle heart, in the Teal & Sage
  palette, replacing the earlier heart-and-shield mark. Implemented as a web
  SVG (`web/src/components/ui/Logo.tsx`) and an equivalent React Native
  component (`mobile/src/components/Logo.tsx`) with no new dependencies.
- **Mobile header**: a shared header (`mobile/src/components/AppHeader.tsx`,
  mounted by `mobile/src/components/Screen.tsx`) shows the logo, application
  name and tagline with a language selector and Profile control, all with 48px
  touch targets.
- **Web footer** refined for alignment, spacing, typography, responsiveness and
  Teal & Sage branding while preserving every existing link and safety message.
- **Tests**: backend pytest **136** passing; web lint, typecheck, production
  build and **111** Vitest tests passing; mobile TypeScript typecheck passing.

### Milestone 3 — Accessibility & Personalization settings enhancement (complete)

A functional (not cosmetic) rework of the accessibility settings on web and
mobile. Every control changes the running application and persists.

- **Heading and card design:** every settings section is one card whose heading
  sits *fully inside* the border (previously the heading floated on the card
  edge like a fieldset legend). Web: `web/src/features/settings/*` cards with
  consistent padding and radius. Mobile: `mobile/src/components/SettingsCard.tsx`.
  Layout: language full width, then text size | contrast, then theme |
  brightness, then the remaining preferences; stacked vertically on mobile.
- **Text size:** percentage slider replacing the Standard/Large/XL choice.
  `80`–`150`, step `5`, default `100`, live percentage read-out and a reset
  control. Applies to headings, paragraphs, labels, buttons, navigation and form
  fields through the shared typography scale; 150% does not clip or overflow.
- **Theme colour:** six selectable themes — **Teal & Sage** (official default),
  Ocean Blue, Warm Sand, Forest Green, Black & White and Lavender Calm — chosen
  from colour previews with a selected-state indicator. Implemented as
  centralized tokens
  (`web/src/styles/index.css` `--palette-*` per `[data-theme]`;
  `mobile/src/theme/theme.ts` `THEME_PALETTES`) resolved by one hook/provider, so
  background, navigation, buttons, cards, borders and accents all repaint with no
  per-component conditionals. The logo and brand identity are unchanged.
- **Brightness:** separate `50`–`100` slider that dims the application
  *surfaces* only (page background, cards, secondary surfaces, navigation
  backgrounds) via colour mixing — never a whole-screen opacity. The UI states
  that this is an app-interface setting, not the physical display brightness.
- **Contrast:** Standard uses the selected theme palette; High Contrast layers a
  stronger black/white + yellow palette on top of whichever theme is selected, so
  both modes work with all six themes.
- **Persistence:** language, text scale, theme, brightness and contrast are stored
  locally for guests and pushed to `/api/v1/profile/preferences` for signed-in
  users, restored after login and after a refresh, and never overwritten with
  defaults on startup (only fields the server actually returns are adopted).
- **Localization:** every new label, description and button exists in English,
  Hindi and Kannada.
- **Tests**: backend pytest **173** passing; Web lint, typecheck, production
  build and **139** Vitest tests passing; Mobile TypeScript and Android export
  passing. The Expo export is a development bundle, not a signed release build.

### Digital Learning and Practice Zone UI

- Web learning page with categories, course cards, progress bars, a four-step
  tutorial and a safety quiz.
- Mobile learning page with a WhatsApp tutorial (device read-aloud), translated
  course/lesson catalogue, lesson navigation and completion.
- Web and Mobile both provide a multilingual digital-safety quiz, a progress
  dashboard, and retryable loading/error states.
- A per-course quiz is available inside an opened course on both platforms:
  three questions chosen to match that course's lessons, immediate feedback with
  an explanation after each answer, a final score, saved score history and a
  retry. The general safety quiz remains separate.
- Practice Zone inside Digital Learning on both platforms.
- Six fictional simulations: railway ticket booking, UPI payment, document
  upload, WhatsApp messages, email and attachments, government application form.
- Learn / Practise / Independent modes, hints, retry, completion summaries and
  missed-step explanation.
- Practice Zone task status only (`ec.practice.progress` on Web,
  `ec.practice.progress.v1` on Mobile). Typed values are never stored.

### Multilingual learning catalogue and learning integration (complete)

- Canonical category, course and lesson records remain the stable catalogue
  entities and retain their existing fields for API compatibility.
- Separate `learning_category_translations`, `course_translations` and
  `lesson_translations` tables store EN/HI/KN localized text, each with a real
  cascading foreign key, a supported-locale check and a unique entity/locale
  constraint.
- Public catalogue APIs accept `locale=en|hi|kn` and return requested/resolved
  locale metadata. They fall back to English translation, then canonical text;
  canonical fallback reports a null resolved locale.
- Migration `0010_learning_catalogue` adds authored EN/HI/KN content:
  8 topics, 5 beginner courses, 32 lessons and one fictional quiz simulation.
  It does not create learner accounts or progress.
- Migration `0012_remaining_learning_topics` adds the three topics that
  previously had no course content: `internet-browsing-basics`,
  `banking-awareness` and `video-calling-social-media` (4 lessons each in EN,
  HI and KN). Every one of the eight topics now has a published course with
  published lessons (8 courses, 44 lessons, 132 translations).
- Web and Mobile load categories, published courses and lessons from the public
  catalogue APIs and show loading, retryable error, honest empty and explicit
  translation-fallback states. Both provide lesson navigation, completion,
  safety quiz and progress views.
- Guest progress is stored locally (Web localStorage, Mobile AsyncStorage).
  Signed-in progress uses owner-scoped backend enrolment, lesson-progress and
  practice-attempt APIs. Quiz answers are not persisted; only the final score
  and completion are saved.

## Phase 4 — Elderly Care (partial)

- Web care page connected to backend CRUD for medicines, appointments and
  emergency contacts, plus emergency access, wellness check-in and a clear
  no-diagnosis notice (`web/src/features/care/api.ts`).
- Mobile medicine and appointment reminders persisted through
  `/api/v1/care/reminders` with device-local notifications, plus emergency
  `tel:112`, saved trusted contacts and a nearby-hospital link.

Remaining: daily routine reminders, appointment-specific sync, reminder history
and server-side reminder delivery.

## Phase 5 — Digital Services Hub (partial)

- Web categories for government, banking/payments, travel, documents and
  communication.
- Four verified official links: IRCTC, India Post, NPCI and UMANG.
- Mobile travel, government, banking, communication, healthcare and daily
  guidance screens.
- Safety education for OTPs, UPI PINs and banking passwords.

Remaining: a larger verified catalogue, link health checks and offline
availability notes.

## Phase 6 — Family Companion (partial)

- Web family page with connections, consent checkboxes, assistance requests,
  emergency link and privacy controls, connected to backend contacts,
  permissions and invitations (`web/src/features/family/api.ts`).
- Mobile trusted contacts, consent switches and permissions persisted through
  `/api/v1/family/contacts`, `/api/v1/family/permissions` and the append-only
  `/api/v1/family/consent-records`.
- Family data is private to the authenticated user; sharing is consent-based and
  recorded.

Remaining: family-side dashboard and account linking for invited members.

## Phase 7 — Security, accessibility and testing (in progress)

Completed:

- Argon2id password hashing, JWT access/refresh tokens, protected `/me`.
- Duplicate-email, weak-password, invalid/expired token, inactive-account and
  generic credential tests.
- Isolated SQLite test database; no real secrets in tests.
- Web tests for navigation, accessibility and all six modules.
- Accessibility settings tests on web covering text-size, theme, brightness and
  contrast selection, persistence and the local-storage fallback.
- EN/HI/KN key parity enforced by TypeScript.
- Mobile Care and Family CRUD persisted through backend APIs with loading,
  empty, error and retry states and input validation.

Remaining:

- PostgreSQL integration tests against a real server.
- Mobile automated tests and device/emulator accessibility checks.
- Rate limiting, account lockout, email verification and password reset.
- External security review and penetration testing.

## Phase 8 — Deployment and release (not started)

- Deploy PostgreSQL and run Alembic migrations.
- Deploy the backend with a real JWT secret and HTTPS.
- Deploy the web app and configure CORS.
- Produce an Android production build; validate iOS.
- Complete release documentation and a GitHub release.

## Immediate next tasks

1. Supply a real `AI_API_KEY` and a device with a microphone, then verify the AI
   Companion end to end: provider answers, speech-to-text and spoken replies.
   Provider integration, browser STT and Android STT exist and are covered by
   mocked/typecheck tests, but no live provider call or physical microphone test
   has been run yet.
2. Add a PostgreSQL integration test job.
3. Add reminder sync and notification permissions testing on Android.
4. Add mobile component tests and device accessibility checks.
5. Add the family-side dashboard and invited-member account linking.
