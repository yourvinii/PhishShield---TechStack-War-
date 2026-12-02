# Design System (`design.md`)

## 1. Visual Direction & References
Inspired by:
- **[animejs.com](https://animejs.com/):** Precision motion choreography, staggered reveals, crisp timeline-driven transitions, technical clarity.
- **[ui.watermelon.sh](https://ui.watermelon.sh/):** Clean composable React + Tailwind v4 cards, subtle 1px borders, high-craft interactive controls, copyable/inspectable UI blocks.
- **[animos.app](http://animos.app/):** Calm, studio-grade dark-first security aesthetic with high-contrast surfaces, subtle glass/border depth, and focused workspace framing.

## 2. Color Tokens
- **Canvas Background:** `#090B10` (deep obsidian)
- **Elevated Surface / Card:** `#11151E` with `1px solid #1E2536` border
- **Subtle Surface / Code / Excerpt Box:** `#0D1017`
- **Primary Text:** `#F3F5F9`
- **Muted / Secondary Text:** `#94A3B8`
- **Brand Accent:** `#38BDF8` (sky cyan) / `#6366F1` (indigo subtle glow)
- **Risk Band Tokens (Semantic):**
  - **Low (0–29):** `#10B981` (Emerald) — bg `rgba(16,185,129,0.12)`, border `rgba(16,185,129,0.35)`
  - **Medium (30–59):** `#F59E0B` (Amber) — bg `rgba(245,158,11,0.12)`, border `rgba(245,158,11,0.35)`
  - **High (60–100):** `#EF4444` (Crimson) — bg `rgba(239,68,68,0.12)`, border `rgba(239,68,68,0.35)`

## 3. Typography & Layout
- **Font Stack:** System UI sans (`Inter`, `-apple-system`, `Segoe UI`, `sans-serif`) + Monospace (`JetBrains Mono`, `Fira Code`, `monospace`) for URLs, excerpts, rule IDs, and safety proof metrics. *(No third-party font CDN requests to honor strict `connect-src 'self'` CSP.)*
- **Grid:** Max-width `1120px` centered container, `24px`–`32px` section spacing, `12px`–`16px` card radius.

## 4. Motion System (Anime.js v4)
- **Analyzer Entrance:** Staggered fade + slight Y-translate (`stagger(60)`) on hero, banner, and input card.
- **Result Reveal:** Timeline animating the risk score counter (`0 -> score`), risk meter bar width, and staggered indicator cards.
- **Safety Proof Pulse:** Subtle emerald status dot pulse indicating `0 external requests`.
- **Accessibility:** Respect `prefers-reduced-motion: reduce` by skipping non-essential transitions.

## 5. UI States
- **Empty:** Clear sample buttons & guidance; dashboard shows helpful empty state if 0 rows.
- **Loading:** Crisp analyzing state ("Running static checks locally… 0 network requests").
- **Error:** Inline validation banner (e.g., empty input, >5,000 chars, rate-limit hit).
