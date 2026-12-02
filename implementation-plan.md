# Implementation Plan — Build Order

1. **Milestone 0 — Planning & Guardrails (Done)**
   - Create `PRD.md`, `TRD.md`, `user-journey.md`, `design.md`, `schema.md`, `implementation-plan.md`, `tracker.md`, `rules.md`, `phase.md`, `memory.md`.
2. **Milestone 1 — Monorepo & Supabase SQL**
   - Initialize root `package.json` (npm workspaces: `packages/analyzer`, `web`, `extension`).
   - Create `.env.example`, `supabase/schema.sql`, `supabase/seed.sql`, ESLint no-network rule for `packages/analyzer`.
3. **Milestone 2 — Analyzer Engine, Dataset & Unit Tests (Engine First)**
   - Build `packages/analyzer` (redactor, defanger, wording rules, URL rules, Levenshtein brand lookalike, weighted scoring + combo boost).
   - Create `packages/analyzer/data/test_cases.json` (~30 synthetic safe cases).
   - Write Vitest unit tests + dataset calibration/accuracy script; verify and commit.
4. **Milestone 3 — Web API + Analyzer & Result UI (P0)**
   - `web/` Next.js App Router + Tailwind v4 + Anime.js v4.
   - `withNetworkBlocked()` wrapper, `POST /api/analyze`, `GET /api/results/[id]`, rate limiting, `zod` validation.
   - `/` Analyzer page (samples, pre-guess, safety banner, extension download section) & `/result/[id]` (highlighted excerpt, breakdown, safety proof, next steps).
   - No-network test (`msw`/`nock`) + API validation tests.
5. **Milestone 4 — JWT Auth & Trainer Dashboard (P0)**
   - `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (`jose` + `bcryptjs`).
   - `middleware.ts` + trainer role check on `/api/admin/summary` & `/api/admin/submissions`.
   - `/login` and `/admin` dashboard (KPI tiles, Recharts charts from SQL views, filterable table + detail drawer).
6. **Milestone 5 — Chrome Extension MV3 & Zip (P0)**
   - `extension/` Vite multi-entry React build (`popup` + `report`), `storage` permission only, manifest permission test, `npm run zip` → `web/public/phishshield-extension.zip`.
7. **Milestone 6 — Deploy P0 + P1 Polish + Final Docs**
   - Deploy `web/` to Vercel, verify live URL + extension against live origin.
   - Add P1 features if time permits (`/practice`, `/dataset`, CSV export, extension opt-in sync & context menu).
   - Finalize `README.md` (judge table, packs used, demo script) & submission text.
