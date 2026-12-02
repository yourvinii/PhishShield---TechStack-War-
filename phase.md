# Project Phases (`phase.md`)

- **Phase 0 (0:00–0:10): Setup & Planning**
  - Lock requirements, create 10 planning files, scaffold monorepo, prepare Supabase `schema.sql` & `seed.sql`.
- **Phase 1 (0:10–0:40): Core Engine (No UI)**
  - Build `packages/analyzer` + `test_cases.json` (~30 synthetic cases).
  - Run unit tests + dataset calibration report; tune weights for sensible Low/Medium/High separation.
- **Phase 2 (0:40–1:00): Web API & Participant UI (P0)**
  - `POST /api/analyze` with `zod`, redaction, `withNetworkBlocked()`.
  - `/` Analyzer page + `/result/[id]` Result page with Anime.js v4 motion & safety proof.
- **Phase 3 (1:00–1:20): Auth & Trainer Dashboard (P0)**
  - JWT cookie auth (`jose` + `bcryptjs`), `/login`, `/admin` with KPIs, Recharts, filtered table & drawer.
- **Phase 4 (1:20–1:30): Hard Gate — Live Web P0 Deployment**
  - Deploy `web/` to Vercel + connect Supabase; smoke-test live URL.
- **Phase 5 (1:30–1:50): Chrome Extension MV3 + P1 Polish**
  - Build `extension/` (popup + report page), manifest permission test, zip into `web/public/phishshield-extension.zip`.
  - Add P1 features (`/practice`, `/dataset`, CSV export, extension opt-in sync) only if P0 is solid.
- **Phase 6 (1:50–2:00): Feature Freeze & Demo Prep**
  - Finalize `README.md`, judge verification table, submission text, and rehearse 60–90s demo.
