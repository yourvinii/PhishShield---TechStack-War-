# TRD — Technical Requirements & Stack

## 1. Monorepo Architecture (npm workspaces)
```text
phishshield/
  packages/analyzer/   # Pure TypeScript analyzer + safe test dataset (NO network imports)
  web/                 # Next.js (App Router, TS, Tailwind CSS v4) + API routes
  extension/           # Chrome MV3 extension (React + Vite multi-entry)
  supabase/            # schema.sql + seed.sql
```

## 2. Core Stack
| Layer | Technology | Notes |
|---|---|---|
| Web & API | Next.js (App Router, TypeScript) | Route handlers for `/api/*`, strict CSP headers in `next.config` |
| Styling & UI | Tailwind CSS v4 + Radix/Lucide | Composable blocks inspired by `ui.watermelon.sh` |
| Motion | Anime.js v4 (`animejs`) | Modular `animate`, `createTimeline`, `stagger` inspired by `animejs.com` |
| Database | Supabase Postgres | Accessed **server-side only** via `SUPABASE_SERVICE_ROLE_KEY` |
| Auth | Custom JWT (`jose` + `bcryptjs`) | `httpOnly` cookie, verified in `middleware.ts` + `/api/admin/*` |
| Charts | Recharts (or Charts Dashboard Kit) | Driven by Supabase SQL views (`v_band_counts`, `v_daily_counts`, etc.) |
| Validation | `zod` | Enforced on every API route handler |
| Extension | Chrome MV3 + React + Vite | Multi-entry build (`popup.html`, `report.html`), `storage` permission only |
| Testing | Vitest + `msw` / `nock` | Unit, API, no-network, dataset accuracy, and manifest permission tests |
| Hosting | Vercel + Supabase | Free tier deployment |

## 3. Packs & Libraries Declaration
- **Bought Required Packs:**
  - `JWT + Role-Based Auth Kit`: JWT cookie auth, role-check middleware, trainer-only `/admin` & `/api/admin/*`.
  - `Testing Pack`: Test cases, manual QA checklist, no-network test.
  - `Deployment Pack`: Free hosting guide & live deployment.
- **Optional Packs (Confirm with user):** `Charts Dashboard Kit`, `Database Pack`, `Frontend Starter / Backend Starter` (used as structural reference for Next.js).
- **Extra Libraries:** `animejs` (v4), `zod`, `jose`, `bcryptjs`, `recharts` (if no Charts Kit), `lucide-react`, `vitest`.

## 4. Security & No-Fetch Architecture
1. **Static Guard:** ESLint `no-restricted-imports` & `no-restricted-globals` on `packages/analyzer` banning `http`, `https`, `net`, `dns`, `axios`, `node-fetch`, `fetch`, `XMLHttpRequest`, `WebSocket`.
2. **Runtime Guard:** `withNetworkBlocked()` temporarily overrides `globalThis.fetch` to throw and count attempts, returning `externalRequests: 0`.
3. **CSP:** `connect-src 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`.
4. **Input Hygiene:** `zod` max 5,000 chars, strip control chars, text-only, no HTML rendering, URL defanging (`hxxps://example[.]test/...`).
