# AGENTS.md --- Elderly Companion

## 1. Project Identity

**Project Name:** Elderly Companion\
**Project Type:** AI-powered digital assistance, digital literacy and
elderly-care platform\
**Target Audience:** Indian elderly citizens, especially Kannada, Hindi
and English speakers\
**Platforms:** Android-first mobile application, iOS-ready architecture,
and responsive web application

### Product objective

Build an accessible, multilingual AI companion that helps elderly
citizens understand technology, learn digital skills, access useful
digital services and manage everyday care activities.

Elderly Companion must feel like one unified product, not a collection
of unrelated mini-applications.

## 2. Product Vision

The product follows four principles:

**Discover → Understand → Practise → Access**

1.  Discover useful digital services and assistance.
2.  Understand technology through simple explanations.
3.  Practise through interactive and safe simulations.
4.  Access verified external services when ready.

The three primary pillars are:

-   AI Assistance
-   Digital Literacy
-   Elderly Care

Digital Services and Family Assistance connect these pillars. The AI
Companion is the central feature.

## 3. Core Product Modules

### Module 1: AI Companion

Build a real AI-powered conversational assistant.

Required capabilities: - Natural-language text conversations. - Voice
input. - Natural spoken responses. - Kannada, Hindi and English
support. - Context-aware assistance. - Simple explanations without
technical jargon. - Step-by-step task guidance. - Controlled navigation
to internal application screens. - Read-aloud functionality.

The AI must communicate through the backend. Never expose AI provider
API keys in frontend code.

Do not implement the AI Companion using only hardcoded keyword matching
or predefined responses.

### Module 2: Digital Learning and Practice

Required capabilities: - Interactive step-by-step tutorials. -
Smartphone learning. - WhatsApp and email guidance. - Video calling and
Maps guidance. - Digital banking awareness. - UPI safety education. -
Government service guidance. - Interactive practice exercises. -
Fictional transaction simulations. - Quizzes and learning progress.

Keep instructions simple and accessible.

### Module 3: Elderly Care

Required capabilities: - Medicine reminders. - Daily routine
reminders. - Appointment reminders. - Emergency contacts. - Emergency
calling shortcuts. - Daily wellness check-ins. - Reminder history.

The platform provides reminders and general assistance. It must not
provide medical diagnoses or prescriptions.

### Module 4: Digital Services Hub

Categories: - Government services. - Banking and payments. - Travel and
tickets. - Communication. - Daily needs.

Use verified official websites and applications wherever possible.
External services must be clearly identified. Do not pretend that
Elderly Companion performs transactions on external platforms.

### Module 5: Family Companion

Required capabilities: - Trusted family member management. -
Consent-based sharing. - Assistance requests. - Family support
dashboard. - Controlled reminder notifications.

Family members must only access information explicitly permitted by the
elderly user.

### Module 6: Accessibility and Personalization

Required capabilities: - Kannada, Hindi and English. - Large text. -
High-contrast mode. - Simple navigation. - Read-aloud support. - Voice
interaction. - Adjustable notification preferences.

Accessibility must be considered during development, not added at the
end.

## 4. Final Technology Direction

Use the following architecture unless a technical limitation is
identified and discussed before changing it.

### Mobile

-   React Native.
-   Expo.
-   TypeScript.
-   Expo Router.

### Web

-   React.
-   TypeScript.
-   Vite.
-   Tailwind CSS.

### Backend

-   Python.
-   FastAPI.
-   REST API.
-   Pydantic validation.

### Database

-   PostgreSQL.
-   SQLAlchemy.
-   Alembic migrations.

### AI and Voice

-   LLM API accessed through FastAPI.
-   Speech-to-text service.
-   Text-to-speech service.
-   Multilingual AI processing.

Keep AI and speech providers replaceable through service interfaces.

### Additional technologies

-   JWT-based authentication.
-   Secure password hashing using Argon2 or bcrypt.
-   AsyncStorage for suitable mobile-local preferences.
-   Expo Notifications for mobile notifications.
-   Git and GitHub for version control.

Do not add unnecessary technologies or dependencies.

## 5. Architecture Rules

Maintain separate applications for mobile, web and backend.

Intended high-level structure:

``` text
elderly-companion/
├── mobile/
├── web/
├── backend/
├── docs/
├── README.md
└── AGENTS.md
```

### Mobile application

Responsible for: - Elderly user experience. - Voice interaction. - AI
chat interface. - Learning modules. - Care reminders. - Emergency
shortcuts. - Mobile notifications.

### Web application

Responsible for: - Accessible elderly-user experience. - AI assistant. -
Digital learning. - Digital services. - Family support dashboard. -
Account and preference management.

### Backend

Responsible for: - Authentication. - User management. - AI processing. -
Speech service integration. - Learning management. - Care management. -
Family permissions. - Digital services. - Notifications. - Database
access.

All persistent application data must be handled through appropriate
backend APIs. Do not connect frontend applications directly to
PostgreSQL.

## 6. Backend Module Organization

Organize the FastAPI backend using clear separation of responsibilities.

Suggested structure:

``` text
backend/
├── app/
│   ├── api/
│   │   └── v1/
│   ├── core/
│   ├── models/
│   ├── schemas/
│   ├── repositories/
│   ├── services/
│   ├── ai/
│   ├── middleware/
│   └── main.py
├── migrations/
├── tests/
├── requirements.txt
└── .env.example
```

Use: - API routes for HTTP endpoints. - Schemas for request and response
validation. - Models for database entities. - Repositories for database
operations. - Services for business logic. - Core for configuration and
shared infrastructure. - AI for provider integrations and AI-specific
logic.

Avoid putting the entire backend into one Python file.

## 7. Coding Standards

### General

-   Write clean, readable and maintainable code.
-   Use meaningful variable and function names.
-   Avoid unnecessary duplication.
-   Keep components modular.
-   Follow existing conventions where they remain appropriate.
-   Add comments only where the logic genuinely needs explanation.
-   Handle errors properly.
-   Never silently ignore important errors.

### TypeScript

-   Enable strict type checking where practical.
-   Avoid unnecessary use of `any`.
-   Use reusable components.
-   Keep API communication in dedicated service modules.
-   Validate external data.

### Python

-   Use type hints.
-   Use Pydantic schemas for API validation.
-   Keep route handlers thin.
-   Separate business logic from API endpoints.
-   Use environment-based configuration.
-   Handle exceptions explicitly.

### UI and UX

-   Prefer large touch targets.
-   Use readable typography.
-   Keep screens simple.
-   Avoid unnecessary animations.
-   Provide clear loading, empty and error states.
-   Never rely on color alone to communicate important information.
-   Ensure voice interaction always has an accessible alternative.

## 8. AI Development Rules

The AI Companion is a core product feature.

### AI requirements

-   Use a real LLM integration.
-   Route requests through FastAPI.
-   Keep provider credentials on the backend.
-   Support Kannada, Hindi and English.
-   Use clear system instructions.
-   Validate AI-generated tool calls.
-   Restrict AI actions to explicitly approved internal operations.
-   Handle provider failures and timeouts.
-   Avoid unnecessarily long responses.

### Voice requirements

-   Implement genuine speech-to-text.
-   Implement natural text-to-speech.
-   Handle microphone permissions.
-   Provide recording and processing feedback.
-   Allow users to cancel voice interactions.
-   Provide typed interaction as an alternative.
-   Handle unsupported languages and speech-recognition failures
    gracefully.

### AI safety

-   Never request or collect OTPs.
-   Never request UPI PINs.
-   Never request banking passwords.
-   Never generate false transaction confirmations.
-   Never claim that an external task has been completed without
    confirmation.
-   Never automatically operate third-party applications.
-   Never provide medical diagnoses or prescriptions.
-   Clearly communicate uncertainty.
-   Prefer verified information for government, banking and healthcare
    guidance.

AI-generated actions must never receive unrestricted database access.

## 9. Security and Privacy Rules

These rules are mandatory.

1.  Never expose API keys in frontend applications.
2.  Never commit `.env` files or secrets.
3.  Provide `.env.example` with placeholder values.
4.  Validate and authorize all backend requests.
5.  Protect personal information.
6.  Use secure authentication.
7.  Enforce role-based and resource-level permissions where required.
8.  Obtain explicit consent for family information sharing.
9.  Do not store OTPs, UPI PINs or banking passwords.
10. Do not perform real banking transactions.
11. Do not store unnecessary sensitive information.
12. Use HTTPS in production.
13. Implement appropriate data retention and deletion controls.

Hiding a frontend screen is not sufficient authorization.

## 10. Existing Repository Preservation Rules

The repository already contains an Expo-based mobile application and
several partially implemented modules.

Before changing code:

1.  Inspect the complete repository structure.
2.  Read the root README and existing project documentation.
3.  Inspect package.json and app.json.
4.  Identify existing reusable components.
5.  Identify implemented, partially implemented and missing features.
6.  Identify current dependencies.
7.  Understand the current routing and state-management approach.

Existing functionality may include: - Onboarding. - Profile and
settings. - Language selection. - Accessibility preferences. - Travel
guidance. - Government service links. - Banking guidance and
simulations. - Communication guidance. - Healthcare reminders. -
Daily-needs guidance. - Interactive learning steps.

Do not assume every feature is fully functional. Verify the
implementation before making claims.

### Preservation policy

-   Reuse working components where appropriate.
-   Improve weak implementations.
-   Replace placeholder functionality when necessary.
-   Refactor outdated architecture when justified.
-   Do not delete working functionality without a clear reason.
-   Do not perform an unnecessary complete rewrite.
-   Preserve useful user-facing features during architectural changes.
-   Explain any breaking change before implementing it.

Maintain a clear distinction between: - Existing functionality. -
Currently implemented changes. - Planned functionality. - Incomplete
functionality.

## 11. Eight Development Phases

Development must follow this sequence.

### Phase 1 --- Foundation and Application Redesign

-   Repository audit.
-   Architecture setup.
-   Mobile and web foundations.
-   Backend foundation.
-   UI design system.
-   Navigation.
-   Database setup.
-   Accessibility and language foundations.

### Phase 2 --- AI Companion

-   FastAPI AI integration.
-   Text chat.
-   Speech-to-text.
-   Text-to-speech.
-   Multilingual support.
-   Context-aware assistance.
-   Controlled internal navigation.

### Phase 3 --- Digital Learning and Practice

-   Tutorial engine.
-   Interactive learning.
-   Simulations.
-   Quizzes.
-   Progress tracking.
-   AI-assisted learning.

### Phase 4 --- Elderly Care

-   Reminders.
-   Notifications.
-   Emergency contacts.
-   Appointment support.
-   Wellness check-ins.

### Phase 5 --- Digital Services Hub

-   Government services.
-   Banking guidance.
-   Travel guidance.
-   Communication guidance.
-   Daily-needs services.
-   Verified external links.

### Phase 6 --- Family Companion

-   Trusted contacts.
-   Invitations.
-   Permissions.
-   Assistance requests.
-   Family dashboard.

### Phase 7 --- Security, Accessibility and Testing

-   Security testing.
-   AI safety testing.
-   Multilingual testing.
-   Accessibility testing.
-   Mobile and web testing.
-   Performance optimization.

### Phase 8 --- Deployment and Final Release

-   Backend deployment.
-   Database deployment.
-   Web deployment.
-   Android production build.
-   Documentation.
-   Final testing.
-   GitHub release.

Do not skip phases without discussing the reason.

## 12. Mandatory OpenCode Workflow

Follow this workflow for every task.

### Step 1: Understand

-   Read relevant files.
-   Inspect existing implementation.
-   Identify dependencies.
-   Understand how the requested feature connects to the rest of the
    application.

### Step 2: Plan

Before making substantial changes, explain: - What will be changed. -
Which files will be affected. - Why the changes are needed. - Whether
database or API changes are required. - Any risks or dependencies.

For small, straightforward changes, a concise plan is sufficient.

### Step 3: Implement

-   Make focused changes.
-   Avoid unrelated modifications.
-   Follow the project architecture.
-   Reuse existing components where appropriate.
-   Do not invent APIs or assume a service is configured.

### Step 4: Verify

Run relevant checks after implementation: - TypeScript type checking. -
Linting where configured. - Backend tests. - API integration tests. -
Build checks where practical.

Do not claim tests passed unless they were actually executed
successfully.

### Step 5: Report

After completing a task, report: - What was implemented. - Files created
or modified. - Dependencies added or removed. - Commands executed. -
Test results. - Remaining limitations. - Recommended next task.

### Step 6: Preserve

-   Avoid overwriting user changes.
-   Do not delete files without justification.
-   Do not force Git resets.
-   Do not commit automatically unless requested.
-   Never push secrets or credentials.

## 13. Dependency Management

Before adding a dependency: 1. Check whether the required functionality
already exists. 2. Check compatibility with the current framework
version. 3. Prefer maintained libraries. 4. Avoid unnecessary
dependencies. 5. Explain why the dependency is required.

Do not upgrade major framework versions casually. Do not change multiple
major dependencies at once without a clear migration plan.

## 14. Documentation Rules

Keep project documentation updated.

Required documents:

``` text
docs/
├── PROBLEM-STATEMENT.md
├── PRD.md
├── DESIGN.md
├── TECH-STACK.md
├── ARCHITECTURE.md
├── API-DOCUMENTATION.md
└── DEVELOPMENT-ROADMAP.md
```

Documentation must accurately describe the implementation.

Do not describe planned functionality as already completed.

Update documentation when: - Architecture changes. - API contracts
change. - Database models change. - Major features are implemented. -
Deployment procedures change.

## 15. Important Development Restrictions

Never: - Rebuild the entire application without approval. - Implement
fake AI and present it as real AI. - Hardcode API keys. - Hardcode
simulated financial data as real banking information. - Collect OTPs,
UPI PINs or passwords. - Execute real payments. - Automatically control
external applications. - Generate unverified government or banking
links. - Share personal information with family members without
consent. - Add complicated interfaces that make the application
difficult for elderly users. - Claim that a feature works without
testing it.

## 16. Definition of Done

A feature is complete only when:

1.  Its functionality is implemented.
2.  It follows the agreed architecture.
3.  Input validation is implemented.
4.  Error handling is implemented.
5.  Accessibility has been considered.
6.  Security and privacy requirements are respected.
7.  Relevant tests have been executed.
8.  Documentation is updated where necessary.
9.  Its limitations are clearly reported.

## 17. Final Instruction to OpenCode

Act as a senior full-stack engineer working on Elderly Companion.

Understand the product before writing code.

Prioritize: 1. Reliability. 2. Accessibility. 3. Security. 4.
Simplicity. 5. Maintainability. 6. Good user experience. 7. Practical
implementation.

Work phase by phase and milestone by milestone.

Do not rush into implementation without understanding the existing
codebase. Do not introduce unnecessary complexity.

Always remember:

**Elderly Companion is being built for elderly citizens, not for
technically advanced users.**

Every design, architecture and implementation decision must make the
product easier, safer and more useful for them.
