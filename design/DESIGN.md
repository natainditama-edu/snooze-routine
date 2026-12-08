# SnoozeRoutine (Violet Night System)

## Overview

SnoozeRoutine uses a precision dark design system built around focused Linear Violet accents over layered cool-dark surfaces for a bedtime commitment and late-night social media scroll-blocking mobile PWA and Capacitor Android application. The low-glare surface palette is engineered for nighttime eye comfort, minimizing harsh brightness before sleep while maintaining clear visual hierarchy across the mellow music sleep timer, bedtime Brain Dump notes, escalating AI unlock challenges (3 to 5 steps), and sleep discipline analytics.

## Colors

- **Primary** (`#5E6AD2`): Primary actions, selected states, active indicators, focus outlines - Linear Violet
- **Primary Hover** (`#4E5BBF`): Hover and pressed feedback on primary actions - Deep Violet
- **Secondary / Brand Stroke** (`#6E79D6`): Emblem outlines, secondary highlights, subtle accent borders - Soft Violet
- **Accent** (`#8A94F0`): Active icons, inline focus highlights, secondary interactive accents - Luminous Violet
- **Background / Canvas** (`#101014`): Base application canvas, full-screen Sleep Lock backdrop, system bars - Near Black
- **Neutral / Card** (`#1B1B25`): Module cards, bottom navigation bar, primary containers - Dark Charcoal
- **Surface / Elevated** (`#1F1F2E`): Challenge gate modal, elevated sheets, dropdown surfaces - Dark Surface
- **Chip Surface** (`#252536`): Nested status badges, code pills, sensor counters - Slate Surface
- **Text Primary** (`#F1F1F4`): Headings, primary body copy, Brain Dump items - Off White
- **Text Secondary** (`#9CA1AB`): Descriptions, metadata, timestamps, helper hints - Muted Cool Gray
- **Border Subtle** (`#2C2C3A`): Hairline dividers, card borders, container outlines - Dark Border
- **Border Control** (`#626675`): Form inputs, interactive secondary buttons, unfocused controls - Control Gray
- **Success** (`#3DD68C`): Disciplined sleep sessions, passed AI challenges, completed notes, padlock keyhole - Emerald
- **Warning** (`#F0C000`): Active countdown notices, screen-exit warnings, pending sensor permissions - Amber Gold
- **Error / Danger** (`#FF6E6E`): Bedtime violations, locked badges, denied permissions, failed checks - Coral Red

## Typography

- **Display Font**: Inter - loaded from Google Fonts
- **Body Font**: Inter - loaded from Google Fonts
- **Code Font**: JetBrains Mono - loaded from Google Fonts

Inter serves as the primary interface typeface at weights 400, 500, and 600. Section and page headings use weight 600 with tight `-0.02em` to `-0.03em` letter spacing for crisp legibility. Body copy uses weight 400 at a `1.5` line height. Item identifiers (`BD-01`, `CH-01`, `LOG-01`), countdown timers, schedule windows, and sensor metrics use JetBrains Mono at `12px` with tabular numerals (`tabular-nums`).

Type scale: `12px` (metadata, chips, monospace identifiers, bottom navigation labels), `14px` (primary body copy, form controls, action buttons), `16px` (section headings), `18px` (modal titles), `20px` (page titles), `24px` (primary metric counters and active schedule window), `30px` (lock-screen live clock).

## Elevation

The dark interface establishes depth through surface luminance steps rather than heavy drop shadows:

- **Level 0 (`#101014`)**: Root application canvas, Sleep Lock screen, and native Android window background.
- **Level 1 (`#1B1B25`)**: Feature cards, module panels, and fixed bottom navigation bar.
- **Level 2 (`#1F1F2E`)**: AI challenge gate modal, interactive overlays, and padlock emblem fill.
- **Level 3 (`#252536`)**: Nested status pills, timer chips, and compact metadata badges.

Modal dialogs pair a soft ambient shadow (`0 24px 48px rgba(0, 0, 0, 0.45)`) with a subtle backdrop blur (`4px`). Active primary cards carry a restrained violet glow (`0 0 24px rgba(94, 106, 210, 0.16)`).

## Components

- **Buttons**: Primary buttons use `#5E6AD2` fill, `#FFFFFF` label text, weight 500 to 600, minimum `36px` to `40px` touch target height, `6px` border radius, and `#4E5BBF` hover state. Secondary buttons use `#101014` or `#1B1B25` fill with a `1px` `#626675` border and `#F1F1F4` text. Destructive and confirmation actions use semantic `10%` to `15%` translucent fills paired with crisp `1px` semantic borders.
- **Cards**: `#1B1B25` background, `1px` `#2C2C3A` border, `8px` to `12px` border radius, and `16px` internal padding. Brain Dump lists and session logs use compact precision rows featuring JetBrains Mono identifiers, status indicators, titles, and category pills.
- **Inputs**: `36px` height, `#101014` or `#1B1B25` background, `1px` `#626675` border, `6px` radius, `14px` Inter or JetBrains Mono text, and `#5E6AD2` focus border with a `0 0 0 2px rgba(94, 106, 210, 0.18)` focus ring.
- **Chips & Badges**: Compact `4px` to `6px` radius, `12px` weight 500 text, `#252536` surface or `10%` to `15%` semantic tint.
- **Checkboxes & Completion Toggles**: Circular `20px` toggle indicators with `1.5px` borders for Brain Dump notes (hollow border when pending, `#3DD68C` emerald check state when completed).
- **Bottom Navigation (Mobile 3 Items)**: Fixed bottom bar on `#1B1B25` with a `1px` `#2C2C3A` top border and three core destinations: **Sleep**, **Stats**, and **Settings**. The active destination displays a top accent bar, `#5E6AD2` translucent pill tint, and `#F1F1F4` text.

## Brand Emblem

The SnoozeRoutine mark combines a `#5E6AD2` crescent moon with an overlapping `#1F1F2E` padlock outlined in `#6E79D6` and accented by a `#3DD68C` emerald keyhole on a `#101014` rounded-square canvas (`#2C2C3A` inner frame). Identical geometry and colors are shared across web favicons, PWA app icons, Capacitor shell headers, and native Android launcher and splash assets. For monochrome Android status-bar notification badges, a pure `#FFFFFF` alpha silhouette with transparent outer bounds and a transparent keyhole cutout is used.

## Spacing & Border Radius

- **Base Grid**: `4px` unit (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`)
- **Border Radius**: `4px` (compact chips), `6px` (buttons and inputs), `8px` (cards and navigation pills), `12px` (modals and lock headers), `9999px` (progress bars and circular indicators)

## Do's and Don'ts

- Keep state transitions snappy (`75ms` to `150ms`) so interactions feel immediate without flashy late-night motion.
- Render all clocks, countdowns, time windows, and item codes in `JetBrains Mono` with tabular numerals.
- Reserve `#5E6AD2` for focused primary actions, active states, and brand accents rather than large background blocks.
- Avoid introducing warm saturated colors outside the semantic tokens; preserve the calm cool-dark nocturnal atmosphere across web and Android.
