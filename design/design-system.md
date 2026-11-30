# Nirikshan AI design system — P0

## Brand

**Nirikshan AI — Speak. Inspect. Act.**

The local SVG mark combines inspection, verification and voice signals. The welcome and workspace illustrations are bundled in `frontend/assets/`; no remote font, icon, or image service is required.

## Color

| Token | Value | Use |
| --- | --- | --- |
| Deep navy | `#102C3C` | Workspace surfaces, headings and primary structure |
| Teal | `#087F72` | Primary actions, progress and brand accents |
| Light background | `#F4F7FA` | Application canvas |
| White | `#FFFFFF` | Content surfaces |
| Amber | `#E9AA42` | Focus ring and emphasis |
| Critical red | `#C83F49` | Critical severity and destructive actions |

Tokens are defined in `frontend/css/variables.css`.

## Typography and layout

Use the system sans-serif stack with a Devanagari fallback. The welcome and role homes are responsive; registration, review, settings and report forms use stacked layouts on narrow screens. Inspector/contractor reports remain distinct from citizen complaints; organization and supervisor features are visibly scoped as local demonstrations.

## Components and accessibility

Reusable navigation, buttons, fields, status labels, voice controls, empty states, dialogs and notifications live in `frontend/js/components/`. The page uses semantic landmarks, labelled fields, visible keyboard focus, 44px-or-larger controls and reduced-motion styles.

The voice controller requests real browser microphone permission only after a user action. A listening animation is shown only during browser recognition; unsupported, denied, no-speech and network states retain a manual route. Speech recognition is browser-provided and may require network access.

## Data and trust boundaries

Profiles, drafts, reports, settings and photos are stored in browser-local storage. Demo records have separate collections. This is not a secure database or authorization boundary. No official authority contacts are shown until verified source information is available. Suggested severity is separate from supervisor verification. Local reports and PDFs are not government submissions or certificates.
