# Elderly Companion - Mobile Foundation

This is an Android-first Expo app built with React Native and TypeScript.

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

Install the Expo Go app on your Android phone and scan the QR code shown
in the terminal. To open the app in a running Android emulator, use:

```sh
npm run android
```

To check TypeScript without starting the app:

```sh
npm run typecheck
```

The current app includes English, Hindi, and Kannada settings, accessible
text and contrast controls, and step-by-step train and bus preparation
guides. The bus guide links to the official AbhiBus service after a
confirmation. On Android it tries the verified AbhiBus app first and
opens its Google Play listing if the app is unavailable; other platforms
open the official website. AbhiBus booking and payment take place outside
Elderly Companion.

The AbhiBus hand-off uses the Android app identity verified by
`https://www.abhibus.com/.well-known/assetlinks.json` and its Google Play
listing (`com.app.abhibus`). A single AbhiBus button stays fixed at the
bottom of every Travel screen. The bus guide covers the complete journey:
route and date search, comparing services, choosing a bus and seat,
boarding and dropping points, passenger details, booking review,
payment safety, and ticket confirmation. The guide's field names follow
the public AbhiBus booking page and may differ slightly in the app.

The bottom navigation contains Home, Profile, and Settings. Government
services are available from the Government Services tile on Home and
include direct links to official DigiLocker, UMANG, UIDAI, and National
Health Authority websites, with an external-site confirmation before
opening.

Travel keeps the booking simulator, AbhiBus Google Play link, and Open
AbhiBus action together in a fixed action panel. The original, clearly
labelled practice interface walks through sample routes, bus choices, seats,
review, and a ₹10,000 fictional payment balance. It never books a ticket,
opens the camera, or collects personal or payment information.

Payments & Banking first asks the learner to choose from eight major Indian
banks, then links to that bank's official website and explains common online
banking tasks and safety. Its UPI practice uses fictional apps, recipients,
and amounts; it never connects to a bank, requests a PIN or OTP, or moves
money. The UPI practice screen shows a non-scannable sample QR illustration
or a fixed fictional number; it does not open the camera, accept real phone
numbers, or request a PIN or OTP. Bank links are shown with an external-site
confirmation.

Communication, Healthcare, and Daily Needs are available from their existing
Home categories. Each module uses the same large, accessible controls and
English, Hindi, and Kannada translations. Step instructions can be read aloud
with the device's installed voice. Where supported, users can dictate into
question and practice fields using the microphone on the phone keyboard; the
app does not run its own speech-recognition service. In step-by-step guides,
supported keyboard dictation can also move to the next or previous step.

Communication includes WhatsApp, Gmail, video-call, Google Maps, and safety
guides, plus fictional message-sending and phishing-identification practice.
Practice text remains on the device and is never sent. Links require
confirmation before opening an external service.

Healthcare includes ABHA and eSanjeevani preparation, appointment and
prescription-order guidance, configurable local reminders, and emergency
contact help. Reminders are created only from schedules the user enters and
require notification permission; reminder names are stored on the device, and
system notifications use generic text. The app does not prescribe medicine
schedules, access health records, or make bookings. Emergency buttons open the
phone dialer; the user must review the number and place the call themselves.

Daily Needs includes grocery, online-shopping, food-delivery, and nearby
essential-service guides. Interactive exercises use fictional products,
prices, addresses, sellers, and order states. They do not place orders or
collect payment information. External links open verified official service
pages, Google Play app listings, or Maps only after confirmation.
