# Elderly Companion — Mobile

An Android-first Expo app built with React Native and TypeScript. This milestone
applies the official **Teal & Sage** design system, adds a clear home dashboard,
embeds a Digital Learning **Practice Zone** with six fictional simulations,
connects the **AI Companion** to the FastAPI backend, and implements real
account registration, sign-in, profile editing (with date of birth and computed
age) and token persistence.

## Requirements

- Node.js 20.19 or newer
- npm
- Expo Go on an Android phone, or an Android emulator

## Run on Android

From this `mobile` folder:

```sh
npm install
npm run start
```

Install the Expo Go app on your Android phone and scan the QR code shown in the
terminal. To open the app in a running Android emulator, use:

```sh
npm run android
```

Checks that do not need a device:

```sh
npm run typecheck          # tsc --noEmit
npx expo config --type public   # validate Expo config
```

## Backend URL for the AI Companion

The AI chat calls the FastAPI backend. The URL is resolved in this order:

1. `EXPO_PUBLIC_API_BASE_URL` when set (required for production builds);
2. the LAN host of the Expo development server with port `8010`
   (`http://<your-computer-ip>:8010`), so a physical phone never calls its own
   localhost;
3. `http://localhost:8010` as a simulator fallback.

Create `mobile/.env` (ignored by Git) for a custom backend:

```sh
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:8010
```

Restart Expo after changing the value. The phone and the computer must be on the
same network, the backend must be started with `--host 0.0.0.0 --port 8010`, and
the computer firewall must allow the connection. `EXPO_PUBLIC_*` values are
public in the bundle: never put provider keys there.

## Navigation

Three bottom tabs with large icons and labels: **Home**, **Profile** and
**Settings**.

Home shows:

- a greeting and a one-line introduction;
- a prominent **AI Companion** card (opens the AI chat);
- cards for **Digital Learning**, **Practice Zone**, **Elderly Care**
  (`/healthcare`), **Digital Services** (`/services`) and **Family Companion**
  (`/family`);
- quick actions for practising a task and emergency help;
- a safety reminder that the product never asks for OTPs, UPI PINs or banking
  passwords.

Profile is always visible; Settings is always visible in the tab bar.

## Design system

- `src/theme/theme.ts` defines the official Teal & Sage palette
  (`#287D78`, `#205D59`, `#E8F3EF`, `#A9C9B5`, `#FFFFFF`, `#F5F7F5`, `#26332D`)
  plus a high-contrast palette.
- `useTheme` selects the normal or high-contrast palette and scales font sizes
  for the three text sizes.
- `Screen`, `AppText` and `BigButton` are the shared primitives. Controls are at
  least 56px tall and the layout works from 320px width upwards.
- No gradients, glassmorphism or gamification; the tab bar uses teal and soft
  sage instead of purple.

## Localisation and accessibility

- English, Hindi and Kannada resources live in `src/i18n/locales/`. The English
  file defines the key set and the other two mirror it.
- Language, text size and contrast persist under `ec.settings.v1` and apply
  across the whole app.
- Voice output uses the device's text-to-speech where available; typed input is
  always available as an alternative.
- Progress bars, switches and text fields carry accessibility labels and values.

## AI Companion

`app/(tabs)/help.tsx` is a working text chat backed by `POST /api/v1/ai/chat`:

- Typed questions are sent with the language chosen on the screen, plus the
  previous turns so the assistant can follow the session. The returned
  `conversation_id` is reused for the next message.
- The transcript is kept in component state only. Nothing is written to
  AsyncStorage or the backend, and clearing the screen starts a new session.
- A spinner and "Writing a simple answer…" status appear while waiting; Send is
  disabled. Errors (network, rate limit, not configured, timeout, provider
  failure, invalid/oversized text) show a translated explanation with a
  **Try again** button that resends the last question.
- Every answer has a **Read this answer aloud** button that uses `expo-speech`
  with an `en-IN`, `hi-IN` or `kn-IN` voice where the device provides one. A
  speech failure shows an alert instead of pretending audio played.
- The microphone button remains an honest preview: it explains that no
  microphone is opened and no audio is recorded. Typed chat never depends on it.
- The notice explains the assistant can make mistakes and warns against sharing
  OTPs, UPI PINs or bank passwords. Unsafe replies are replaced on the server.

The backend must have `AI_API_KEY` configured. Without it the screen reports
that the helper is not switched on; no answer is invented.

## Accounts and Profile

- `src/services/api.ts` resolves the backend origin (`EXPO_PUBLIC_API_BASE_URL`
  or the Expo dev server LAN IP on port 8010) for both AI chat and account APIs.
- `src/services/account.ts` and `src/context/AccountContext.tsx` persist native
  JWTs with Expo SecureStore (`ec.mobile.tokens.v1`), migrate older AsyncStorage
  tokens on first read, refresh expired access tokens once, and fetch/update
  profile and preferences. Expo web uses AsyncStorage.
- `app/signin.tsx` and `app/register.tsx` provide large-target accessible forms
  with validation, password visibility toggle and translated error states.
- `app/(tabs)/profile.tsx` displays the signed-in profile (including date of
  birth and backend-computed age), inline profile editing and sign-out, or a
  clear guest state with Sign in / Create account actions.

## Digital Learning and Practice Zone

`app/(tabs)/learn.tsx` shows a WhatsApp tutorial (step-by-step with read-aloud),
course cards with progress bars, and an entry to the Practice Zone.

The Practice Zone (`src/practice/`) is **part of Digital Learning**, not a
separate game. Six fictional tasks are defined in `tasks.ts`:

1. Railway ticket booking
2. UPI payment
3. Document upload
4. WhatsApp messages
5. Email and attachments
6. Government application form

Each task runs through three generic steps (enter sample details → review →
confirm) and supports three modes:

- **Learn** — every step is explained and the active area is highlighted;
- **Practise** — hints are available on request and feedback is forgiving;
- **Independent** — no instructions; the completion summary lists steps where
  help was needed.

Every screen shows a "Practice Mode" notice and states that nothing is booked,
paid, uploaded, sent or submitted. Only task status and a timestamp are stored,
under `ec.practice.progress.v1`; typed sample values are never persisted. There
are no coins, points, streaks or leaderboards.

## Family Companion (local consent UI)

`app/family.tsx` stores a trusted contact and three consent switches (reminders,
learning progress, emergency details) under `ec.family.v1`. It clearly states
that no account is connected, no invitation is sent and nothing is shared unless
the user enables it; consent can be withdrawn at any time. Assistance requests
create a local note only.

## Existing guides (preserved)

The app still includes English, Hindi and Kannada settings, accessible text and
contrast controls, and step-by-step train and bus preparation guides. The bus
guide links to the official AbhiBus service after confirmation. On Android it
tries the verified AbhiBus app first and opens its Google Play listing if the
app is unavailable; other platforms open the official website. AbhiBus booking
and payment take place outside Elderly Companion.

The AbhiBus hand-off uses the Android app identity verified by
`https://www.abhibus.com/.well-known/assetlinks.json` and its Google Play
listing (`com.app.abhibus`). A single AbhiBus button stays fixed at the bottom of
every Travel screen. The guide covers route and date search, comparing services,
choosing a bus and seat, boarding and dropping points, passenger details,
booking review, payment safety and ticket confirmation.

Government Services are reachable from the Services area and include direct
links to official DigiLocker, UMANG, UIDAI and National Health Authority
websites, with an external-site confirmation before opening.

Travel keeps the booking simulator, AbhiBus Google Play link and Open AbhiBus
action together in a fixed action panel. The clearly labelled practice
interface walks through sample routes, bus choices, seats, review and a ₹10,000
fictional payment balance. It never books a ticket, opens the camera or collects
personal or payment information.

Payments & Banking first asks the learner to choose from eight major Indian
banks, then links to that bank's official website and explains common online
banking tasks and safety. Its UPI practice uses fictional apps, recipients and
amounts; it never connects to a bank, requests a PIN or OTP, or moves money. The
UPI practice screen shows a non-scannable sample QR illustration or a fixed
fictional number; it does not open the camera, accept real phone numbers or
request a PIN or OTP. Bank links require external-site confirmation.

Communication, Healthcare and Daily Needs are available from their existing
screens. Each uses the same large, accessible controls and English, Hindi and
Kannada translations. Step instructions can be read aloud with the device's
installed voice. Where supported, users can dictate into question and practice
fields using the phone keyboard microphone; the app does not run its own
speech-recognition service.

Communication includes WhatsApp, Gmail, video-call, Google Maps and safety
guides, plus fictional message-sending and phishing-identification practice.
Practice text remains on the device and is never sent.

Healthcare includes ABHA and eSanjeevani preparation, appointment and
prescription-order guidance, configurable local reminders and emergency contact
help. Reminders are created only from schedules the user enters and require
notification permission; reminder names are stored on the device and system
notifications use generic text. The app does not prescribe medicine schedules,
access health records or make bookings. Emergency buttons open the phone dialer;
the user must review the number and place the call themselves.

Daily Needs includes grocery, online-shopping, food-delivery and nearby
essential-service guides. Interactive exercises use fictional products, prices,
addresses, sellers and order states. They do not place orders or collect payment
information.

## Known limitations

- There is no mobile unit-test harness yet. Verification uses TypeScript checks
  and Android Expo exports; real device/emulator checks for layout,
  screen-reader output, keyboard behaviour and notification recovery remain.
- AI Companion voice input (speech-to-text) is not implemented; the microphone
  button is an honest preview. Read-aloud uses the device voice and depends on
  installed language data. AI requests are unauthenticated and limited per IP by
  the backend.
- AI conversation history is held in memory only and lost when the screen is
  cleared or the app restarts.
- Practice progress and family preferences are local to the device.
- Family invitations and permission enforcement need backend APIs.
- Translations need review by native Hindi and Kannada speakers.
