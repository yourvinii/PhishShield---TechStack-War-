# PhishShield — Explainable Phishing Awareness & Triage

**PhishShield** is a training and triage tool where students and staff paste a suspicious message or URL as text and receive an immediate, explainable risk assessment based on static wording, attachment, and URL-structure heuristics—**without ever fetching submitted URLs, executing files, or collecting credentials**. Trainers log in to a JWT-protected dashboard to view aggregate submissions, risk band trends, top triggered indicators, and learner accuracy.

---

## Architecture (npm Workspaces)

```text
phishshield/
  packages/analyzer/   # Pure TypeScript static analyzer + 30-case synthetic dataset (ZERO network imports)
  web/                 # Next.js (App Router, TypeScript, Tailwind v4, Anime.js v4) + API routes
  extension/           # Chrome MV3 extension (React + Vite multi-entry, local analysis)
  supabase/            # schema.sql (tables, SQL views, strict RLS) + seed.sql (40 demo rows)
```

---

## How We Guarantee URLs Are Never Fetched

1. **Zero-Network Pure Analyzer (`packages/analyzer`):** Enforced by ESLint (`no-restricted-imports` & `no-restricted-globals`) banning `http`, `https`, `net`, `dns`, `axios`, `node-fetch`, `undici`, `fetch`, `XMLHttpRequest`, and `WebSocket`, plus a Vitest source-scan test.
2. **Runtime Network Guard (`web/src/lib/network-guard.ts`):** `POST /api/analyze` executes `analyzeInput()` synchronously inside `withNetworkBlocked()`, which temporarily replaces `globalThis.fetch` with a throwing stub and returns `externalRequests: 0`.
3. **Strict CSP (`web/next.config.ts`):** `connect-src 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `object-src 'none'`. *(Trade-off note: `script-src 'self' 'unsafe-inline'` is used for Next.js App Router hydration compatibility in this 2-hour sprint; a nonce-based CSP is the recommended production hardening step.)*
4. **Minimal Chrome Extension Permissions (`extension/manifest.template.json`):** Requests only `storage` and `contextMenus` (no `tabs`, `activeTab`, `scripting`, `webRequest`, `cookies`, `history`, `content_scripts`, or `<all_urls>`).
5. **Credential Redaction & Defanging:** `password:`, OTP/PIN codes, and Luhn-valid card numbers are redacted before display/storage. URLs are defanged (`hxxp://`, `[.]`) and rendered as escaped text only; only a `<= 200`-char redacted excerpt is stored.

---

## Judge Verification Table

| Judge's Question | Where in the Code | How to Verify |
|---|---|---|
| **Are submitted URLs ever fetched or executed?** | `packages/analyzer/eslint.config.mjs`, `web/src/lib/network-guard.ts`, `web/next.config.ts` | Run `npm test` (no-network test + source scan), or open DevTools → Network while analyzing a URL: only `POST /api/analyze` on our own origin appears, and the Safety Proof box shows `externalRequests: 0`. |
| **Is the assessment explainable?** | `packages/analyzer/src/rules-wording.ts`, `rules-url.ts`, `web/src/components/ResultView.tsx` | Every triggered rule returns `{ id, category, severity, points, title, explanation, evidence, span }` and renders as inline highlights + point breakdown. |
| **Does it avoid false certainty / "safe" guarantees?** | `packages/analyzer/src/samples.ts`, `ResultView.tsx` | No probability % is shown; Low band explicitly states: *"Few warning signs found. This does not guarantee the message is safe."* |
| **Are credentials collected or stored?** | `packages/analyzer/src/sanitize.ts`, `web/src/lib/db.ts` | Paste `password: mySecret123` or a Luhn card number—it is redacted to `[REDACTED]` / `[REDACTED_CARD]`, warned in the UI, and never stored raw. |
| **Is the trainer dashboard role-protected?** | `web/src/middleware.ts`, `web/src/lib/auth.ts`, `web/src/app/api/admin/*` | Unauthenticated `GET /api/admin/summary` returns `401`; `/admin` redirects to `/login`. Verified via `jose` `httpOnly` JWT cookie (`role === 'trainer'`). |

---

## Tech Stack & Packs Used

### Confirmed Bought Packs
- **JWT + Role-Based Auth Kit:** Custom `httpOnly` JWT cookie auth (`jose` + `bcryptjs`), `middleware.ts` route protection, and trainer-only `/admin` + `/api/admin/*` guards.
- **Testing Pack:** Vitest unit tests, API validation/auth tests, `withNetworkBlocked()` no-network test, 30-case dataset accuracy test, and MV3 manifest permission test.
- **Deployment Pack:** Vercel hosting setup for Next.js + hosted Supabase Postgres (`supabase/schema.sql`, `supabase/seed.sql`).
*(Confirm optional packs with team before final submission if Charts Dashboard Kit / Database Pack / Starters were also purchased.)*

### Extra Libraries
- `animejs` (v4) — score counter, meter, and staggered UI transitions
- `zod` — strict input validation on every API route
- `jose` & `bcryptjs` — JWT signing/verification and password hashing
- `recharts` — trainer dashboard charts
- `lucide-react` — UI icons
- `vitest` — unit, API, and manifest testing

---

## Local Setup & Running Tests

```bash
# 1. Install dependencies across all workspaces
npm install

# 2. Configure environment variables (copy .env.example -> web/.env.local)
cp .env.example web/.env.local

# 3. Run all tests (analyzer + web API/no-network + extension manifest)
npm test

# 4. Run the 30-case synthetic dataset evaluation report
npm run report:dataset

# 5. Build the Chrome extension zip (outputs to web/public/phishshield-extension.zip)
npm run zip:ext

# 6. Start the Next.js dev server
npm run dev:web
```

---

## Chrome Extension (Load Unpacked Steps)
1. Download `phishshield-extension.zip` from the home page (`/phishshield-extension.zip`) and unzip it.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the unzipped `dist/` folder.

---

## Demo Accounts & 60-Second Demo Script

- **Trainer Login (`/login`):**
  - Email: `trainer@demo.test`
  - Password: `TrainerDemo2026!` (or `TRAINER_SEED_PASSWORD` in env)

### 60-Second Demo Script
1. Open `/` and point out the persistent **Zero-fetch** banner.
2. Open **DevTools → Network** tab.
3. Click **Load Sample 1 (High Risk)**, select **Phishing**, and click **Analyze Safely**.
4. Show `/result/[id]`: High Risk score breakdown, inline highlighted indicators, **Safety Proof (`externalRequests: 0`)**, and **Network tab showing zero external requests**.
5. Return to `/`, click **Load Sample 2 (Low Risk)**, and click **Analyze Safely** → show Low Risk band + *"does not guarantee the message is safe"* wording.
6. Open `/admin` (log in as `trainer@demo.test`), show KPIs, Recharts aggregates, and click a row to open the redacted detail drawer.

### Demo-Day Checklist
- Open the live deployed URL 5 minutes before judging to warm up the server.
- Keep a backup screen recording of the 60-second demo ready.

---

## Paste-Ready Submission Text
- **Project name:** PhishShield
- **What did you build?** PhishShield is an explainable phishing awareness and triage platform (Next.js, Supabase, and an MV3 Chrome extension) where students and staff paste suspicious messages or URLs as text and receive a transparent risk breakdown and safe next steps—without ever fetching links or storing credentials. Trainers get a JWT-protected dashboard with aggregate risk trends and learner accuracy.
- **Tech stack / packs used:** Next.js (App Router, TypeScript, Tailwind CSS v4), Supabase Postgres, MV3 Chrome Extension (React + Vite), JWT + Role-Based Auth Kit, Testing Pack, Deployment Pack; extra libraries: `animejs`, `zod`, `jose`, `bcryptjs`, `recharts`, `vitest`.
- **Known limitations:** Static heuristics only; results are educational triage signals, not a safety guarantee, and no live threat-intelligence lookups are performed by design.
