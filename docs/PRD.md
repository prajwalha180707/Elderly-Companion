# Product Requirements Document (PRD)

> **Implementation status (2026-12-12):** This document includes the original
> requirements and historical planning. Current application state is Web and
> Mobile Learning/Practice, Care, Digital Services, Family, AI text chat,
> Accounts/Profile and accessibility settings connected to FastAPI where
> implemented. See `docs/API-DOCUMENTATION.md` and the latest test report for
> verified details. Email verification/recovery and speech-to-text remain
> incomplete; PostgreSQL integration has not been run on this machine.

## Product

Elderly Companion is an AI-powered digital assistance, digital literacy and
elderly-care platform for Indian elderly citizens, with Kannada, Hindi and
English support across mobile and web.

## Status legend

- **Implemented** — working in the current mobile and/or web app.
- **Partial** — some functionality exists but is incomplete.
- **Planned** — not implemented yet.

## Module status

### Module 1 — AI Companion

| Requirement                        | Status                                         |
| ---------------------------------- | ---------------------------------------------- |
| Natural-language text conversation | Implemented through backend LLM provider      |
| Voice input (speech-to-text)       | Planned                                        |
| Natural spoken responses (TTS)     | Partial (device read-aloud only)               |
| Kannada, Hindi, English            | Supported by request-language prompt          |
| Context-aware assistance           | Planned                                        |
| Step-by-step task guidance         | Implemented (guided tutorials and Practice Zone)|
| Controlled internal navigation     | Planned                                        |

The AI screens send typed questions to the backend. Speech-to-text is not
implemented; device/browser read-aloud provides the available voice output.
`VoiceHelp` keyword matching is used only for local guide navigation and is not
presented as AI.

### Module 2 — Digital Learning and Practice

| Requirement                        | Status                                        |
| ---------------------------------- | --------------------------------------------- |
| Interactive step-by-step tutorials | Implemented (web tutorial, mobile GuidedSteps)|
| Smartphone / WhatsApp / email help | Implemented (existing guides + lessons)       |
| Video calling and Maps guidance    | Implemented (mobile guides)                   |
| Banking and UPI safety education   | Implemented (mobile guides + web content)     |
| Government service guidance        | Implemented (mobile guides + web services)    |
| Interactive practice exercises     | Implemented (Practice Zone, web and mobile)   |
| Fictional transaction simulations  | Implemented (six simulations, three modes)    |
| Quizzes                            | Implemented (web safety quiz)                 |
| Learning progress tracking         | Partial (local course cards and practice status)|

The Practice Zone is part of Digital Learning, not a separate gaming module.
Simulations cover railway booking, UPI payment, document upload, WhatsApp
messages, email attachments and a government application form. Learn, Practise
and Independent modes are available. Only task status is stored; typed sample
values are never persisted. There are no points, coins or leaderboards.

### Module 3 — Elderly Care

| Requirement                 | Status                                      |
| --------------------------- | ------------------------------------------- |
| Medicine reminders          | Implemented (mobile, local notifications)   |
| Daily routine reminders     | Planned                                     |
| Appointment reminders       | Partial (generic reminder kind)             |
| Emergency contacts          | Implemented (mobile, local)                 |
| Emergency calling shortcut  | Implemented (tel:112 and saved contact)     |
| Daily wellness check-ins    | Implemented as a local web check-in         |
| Reminder history            | Partial (saved reminder list on mobile)     |

The platform provides reminders and general assistance; it does not diagnose or
prescribe. Web and mobile both show this limitation.

### Module 4 — Digital Services Hub

| Category               | Status                                     |
| ---------------------- | ------------------------------------------ |
| Government services    | Implemented (mobile guides, web directory) |
| Banking and payments   | Implemented (mobile guides, web education) |
| Travel and tickets     | Implemented (mobile guides, web directory) |
| Communication          | Implemented (mobile guides, web education) |
| Daily needs            | Implemented (mobile guides, web directory) |

Web lists four verified official links (IRCTC, India Post, NPCI, UMANG) and
opens them with `rel="noreferrer noopener"`. External services are clearly
identified. The product does not perform transactions on external platforms and
never asks for OTPs, UPI PINs or banking passwords.

### Module 5 — Family Companion

| Requirement                       | Status                                       |
| --------------------------------- | -------------------------------------------- |
| Trusted family member management  | Partial (local trusted contact)              |
| Consent-based sharing             | Partial (consent switches; not enforced by an API yet) |
| Assistance requests               | Partial (local notes; no message is sent)    |
| Family support dashboard          | Partial (web dashboard sections)             |
| Controlled reminder notifications | Planned                                      |

Sharing is off by default. The UI explains that no account is connected, no
invitation is sent and no family member is contacted. Consent can be withdrawn.

### Module 6 — Accessibility and Personalization

| Requirement                 | Status                                    |
| --------------------------- | ----------------------------------------- |
| Kannada, Hindi, English     | Implemented                               |
| Large text (3 sizes)        | Implemented (web 2 sizes, mobile 3 sizes) |
| High-contrast mode          | Implemented                               |
| Simple navigation           | Implemented                               |
| Read-aloud support          | Implemented (device TTS)                  |
| Voice interaction           | Partial (typed input; microphone not connected) |
| Adjustable notifications    | Partial (local reminder scheduling)       |

## Non-goals for the current milestone

- Real financial transactions or UPI operations.
- Collecting OTPs, UPI PINs or banking passwords.
- AI features presented as working before a provider is connected.
- Automatic control of third-party applications.
- Medical diagnosis or prescriptions.
- Sharing family information without explicit consent.
