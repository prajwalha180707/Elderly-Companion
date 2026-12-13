# Design

## Brand direction

**Simple technology. Independent living.** Elderly Companion should feel calm,
clear and trustworthy. The interface avoids gradients, glassmorphism, hero
imagery, dense dashboards and gamification. Every screen prioritises reading
comfort, large controls and one obvious next action.

### Official mark

The brand mark is an **open book with a subtle heart**, expressing
**Learning + Companionship + Independent Living**. It is drawn in the Teal &
Sage palette, stays legible at small sizes and carries no decorative clutter.

- Web: `web/src/components/ui/Logo.tsx` (inline SVG using `currentColor`). It is
  decorative (`aria-hidden`) because the brand name beside it already conveys the
  meaning to assistive technology.
- Mobile: `mobile/src/components/Logo.tsx` (React Native `View`/`Text`, no extra
  dependency) with an equivalent accessible-hidden treatment.

The name **Elderly Companion** and the tagline **Simple technology. Independent
living.** are unchanged and used consistently on web and mobile.

## Official palette — Teal & Sage

Teal & Sage is the official brand theme and the default for every new account
and guest. Both the web tokens (`web/src/styles/index.css`) and the mobile theme
(`mobile/src/theme/theme.ts`) use the same values.

| Token        | Value     | Use                                           |
| ------------ | --------- | --------------------------------------------- |
| Primary Teal | `#287D78` | Primary buttons, active tabs, focused controls |
| Deep Teal    | `#205D59` | Emphasis text, section eyebrows, hover states  |
| Soft Sage    | `#E8F3EF` | Supporting panels, guidance boxes, empty states|
| Sage Accent  | `#A9C9B5` | Decorative borders and gentle highlights       |
| White        | `#FFFFFF` | Cards and input surfaces                       |
| Off-white    | `#F5F7F5` | Page background                                |
| Main text    | `#26332D` | Body and heading text                          |

Supporting semantic colours: success `#1E6B4F`, warning `#8A5A00`, danger
`#B42318`. Colour is never the only signal; each also has text, an icon and a
label.

### Theme colour

Alongside Teal & Sage, five extra themes are offered as a personalization
preference: **Ocean Blue**, **Warm Sand**, **Forest Green**, **Black & White**
(a deliberately monochrome palette for people who prefer no colour) and
**Lavender Calm** (a low-saturation calm palette). Every theme defines the same
semantic tokens, so no component contains a theme-specific colour.

- **Web:** each theme redefines the `--palette-*` variables under
  `[data-theme="<name>"]`. A single unlayered `:root` block maps them onto the
  semantic `--color-*` tokens used by Tailwind utilities (`bg-surface`,
  `text-ink`, `border-line`, `text-brand`). Because the selector is attribute
  only, a swatch element can carry its own `data-theme` and preview the real
  palette without duplicating colour values in TypeScript.
- **Mobile:** `THEME_PALETTES` holds one palette object per theme and
  `useTheme()` resolves the active one.

Changing the theme repaints the background, navigation, buttons, cards,
borders, accents and interactive controls. It never alters the official Elderly
Companion logo or brand identity: the mark is drawn with its own colours.

### Interface brightness

A separate brightness preference (50%–100%, default 100%) darkens the
*interface surfaces only* — page background, card and secondary surfaces and the
navigation background. Text, borders and button colours keep their full value,
so lowering brightness never fades or hides content; the application is never
dimmed with a whole-screen opacity effect. Web implements this with
`color-mix(in srgb, <surface> var(--ui-keep), #000)` driven by a `--ui-dim`
variable; mobile blends the surface colours toward black in `dimSurfaces()`.
This controls the application interface only, not the physical display
brightness.

### Contrast mode

High-contrast mode swaps surfaces to black/white, text to pure white/black and
primary actions to yellow `#FFD400` with black text. It is implemented by
overriding CSS custom properties on the web (`html[data-contrast="high"]`,
higher specificity than the theme selector) and a dedicated palette object on
mobile, so no component needs a special case. It works on top of all four
themes, keeps focus indicators and borders visible and removes decorative
shadows.

## Typography

- Base size is 18px on the web. A **text-size percentage** preference (80%–150%,
  default 100%, steps of 5%) scales every rem-based size on the web and every
  `fs()`-scaled size on mobile, so headings, labels, buttons, navigation and
  form fields grow or shrink together.
- At 150% the layout stays usable: web adds `overflow-wrap: anywhere` and
  `max-width: 100%` for media, and mobile uses flexible containers and wrapping
  labels instead of fixed heights.
- Noto Sans with Noto Sans Kannada and Devanagari fallbacks; the mobile app uses
  the platform font.
- Headings are bold and short. Body line height is generous (1.4-1.6).
- All three languages use the same layout; Kannada and Devanagari text wraps
  naturally without fixed-height containers.

## Layout and components

- Maximum readable width on the web; 20px page padding on mobile.
- Cards use a 1-1.25rem radius, a 2px border and a restrained shadow.
- Controls are at least 56px tall on mobile and 48px on the web; primary
  actions are full-width on small screens.
- The settings screen is a card-based control centre: each section is a
  `SettingsCard` whose heading sits **inside** the card border with the
  description directly below it, using identical padding, radius and spacing.
- Shared web primitives: `Button`, `Card`, `SectionCard`, `SettingsCard`,
  `PageHeader`, `TextField`, `OptionGroup`, `ChoiceGroup`, `RangeControl`,
  `ThemePicker`, `FormNotice`, `Badge`, `ProgressBar`, `Header`, `Footer`.
- Shared mobile primitives: `Screen`, `AppText`, `BigButton`,
  `SettingsCard`, `SettingsControls`, `PercentSlider`, `ExternalLinkButton`,
  `GuidedSteps`, `VoiceHelp`.

## Navigation

- Web: header with main menu, language select, profile entry and a visible skip
  link; dashboard links to AI Companion, Digital Learning, Practice Zone,
  Elderly Care, Digital Services and Family Companion. Settings and Profile are
  always visible.
- Mobile: three bottom tabs (Home, Profile, Settings) with large icons and
  labels. Home links to the AI preview, Learning, Practice Zone, Care, Services
  and Family. Secondary screens open from those cards.
- No hidden gestures or long-press-only actions.

## Practice Zone design

The Practice Zone lives inside Digital Learning and is **not** a separate game.
It uses realistic categories with clearly fictional content:

1. Railway ticket booking
2. UPI payment
3. Document upload
4. WhatsApp messages
5. Email and attachments
6. Government application form

Every simulation states "Practice Mode" and explains that nothing is booked,
paid, uploaded, sent or submitted. Each has three modes:

- **Learn** — every step is explained and the active area is highlighted; voice
  prompts use device text-to-speech where available.
- **Practise** — instructions are hidden behind an optional hint; feedback is
  forgiving and any step can be retried.
- **Independent** — no instructions; the completion summary lists steps where
  the person needed help.

Screens use large inputs, visible progress, Back/Next controls and EN/HI/KN
copy. Only task status and timestamps are stored locally. Typed sample values are
never persisted. There are no coins, points, streaks or leaderboards.

## Accessibility

- English, Hindi and Kannada with all UI keys translated.
- Text size and high-contrast preferences persist locally.
- Voice output uses device TTS and always has a typed alternative.
- Form errors are announced, tied to fields and repeated in a summary.
- Keyboard focus is always visible on the web; tabs support arrow/Home/End.
- Landmarks, heading order, labels and table/list semantics are provided.
- Touch targets are large and spaced; layouts work from 320px to desktop.
- Web has reduced-motion handling and a skip link.

## Account and safety patterns

- Sign-in and registration screens call the backend. The Web client stores
  bearer tokens in browser storage; Mobile uses Expo SecureStore on native
  platforms and migrates prior AsyncStorage tokens on first read. Web HttpOnly
  cookie storage remains a security improvement to assess.
- Family sharing is off until the elderly user switches it on; consent can be
  withdrawn.
- External services are labelled and opened explicitly. The product never asks
  for OTPs, UPI PINs or banking passwords, never performs real payments and
  never diagnoses or prescribes.
