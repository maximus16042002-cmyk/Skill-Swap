---
name: Skill Swap
description: Mount Carmel College peer-to-peer student skill exchange design system
colors:
  brand-primary: "#2563eb"
  brand-deep: "#1d4ed8"
  carmel-accent: "#e11d48"
  gold-reward: "#f59e0b"
  ink-dark: "#060a14"
  surface-dark: "#0b1120"
  surface-light: "#ffffff"
  muted-light: "#f8fafc"
typography:
  display:
    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif'
    fontWeight: 800
    lineHeight: 1.15
  body:
    fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  md: "12px"
  lg: "16px"
  xl: "24px"
  full: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.brand-primary}"
    textColor: "{colors.surface-light}"
    rounded: "{rounded.md}"
    padding: "8px 18px"
  card-surface:
    backgroundColor: "{colors.surface-light}"
    rounded: "{rounded.lg}"
    padding: "20px"
---

## Overview

Skill Swap's incumbent visual system combines a royal-blue (`brand`) primary palette, crimson-rose (`carmel`) campus accent, and amber (`gold`) gamification/achievement accent over a dark-first (`ink-950`) or light (`slate-100`) canvas.

## Colors

- **Primary (`brand`):** `#3b82f6` / `#2563eb` / `#1d4ed8` — primary CTAs, active navigation, focus rings, match progress.
- **Secondary / Campus Accent (`carmel`):** `#f43f5e` / `#e11d48` — Mount Carmel College identity, unread badges, destructive alerts.
- **Tertiary / Achievement (`gold`):** `#f59e0b` / `#d97706` — XP, levels, star ratings, completion rewards.
- **Neutrals:** `ink-950` (`#060a14`), `ink-900` (`#0b1120`), `slate-900`, `slate-100`, `white`.

## Typography

- **Primary & Display Stack:** `"Plus Jakarta Sans", Inter, system-ui, -apple-system, sans-serif` with OpenType features `"cv02", "cv03", "cv04", "cv11"`.
- **Hierarchy:** `h1` bold/black (`font-black tracking-tight`), uppercase tracked `.eyebrow` labels (`11px`, `tracking-[0.14em]`), and `14px` body copy.

## Layout

- **Public Marketing (`PublicLayout`):** Sticky `glass-header` navbar (`max-w-7xl`), full-bleed hero/bento sections, footer.
- **Authenticated App (`AppShell`):** Left sidebar (`256px` on `lg+`), sticky top bar with global search (`Ctrl+K` command palette), notifications, theme toggle, user menu, and bottom mobile tab bar on small viewports.

## Elevation & Depth

- **Light Mode:** `shadow-card` (`0 1px 2px rgba(15,23,42,0.04), 0 4px 16px -4px rgba(15,23,42,0.08)`).
- **Dark Mode:** `shadow-card-dark` (`1px` inset top highlight + deep drop shadow) and `bg-slate-900/60` translucent surfaces.

## Shapes

- **Cards / `.surface`:** `rounded-2xl` (`16px`), auth/hero containers `rounded-3xl` (`24px`), buttons/inputs `rounded-xl` (`12px`), chips/badges `rounded-full`.

## Components

- **`Button` (`src/components/common/Button.jsx`):** 10 variants (`primary`, `carmel`, `gold`, `secondary`, `outline`, `ghost`, `white`, `ghost-white`, `danger`, `success`).
- **`primitives.jsx`:** `Skeleton`, `CardSkeleton`, `EmptyState`, `ProgressRing`, `ProgressBar`, `PageHeader`, `Tabs`, `SkillChip`, `StarRating`, `Pill`.

## Do's and Don'ts

- **Do:** Maintain clear contrast on muted labels (`text-slate-600 dark:text-slate-400` minimum on light/dark cards) and respect `prefers-reduced-motion`.
- **Don't:** Introduce ungrounded purple/violet-to-pink gradients or decorative `bg-clip-text` headings that dilute the academic campus identity.
