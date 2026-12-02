# PRD — PhishShield: Explainable Phishing Awareness & Triage

## 1. Problem Statement
Students and staff receive suspicious messages and URLs daily but often lack the knowledge to identify warning signs or report them safely. Clicking a link or pasting real credentials into an untrusted tool creates risk.

## 2. Product Goal
**PhishShield** is an explainable phishing awareness and triage training tool. Users submit a suspicious message or URL as text and receive an immediate, human-readable risk assessment based on static, local heuristics—**without ever fetching URLs, executing files, or collecting credentials**. Trainers get an authenticated dashboard showing aggregate submissions, indicator trends, and learner accuracy.

## 3. Target Users
- **Participants (Students / Staff):** Paste suspicious messages or URLs in the web analyzer or Chrome extension, optionally guess the risk, and learn *why* specific phrases or URL patterns are risky—plus safe next steps.
- **Trainers / Admins:** Log in to `/admin` to monitor aggregate submission volume, risk band distribution, top triggered indicators, and learner guess accuracy.

## 4. Strict Scope Priorities
### P0 (Must-Have MVP — Never Cut)
1. **Shared Pure-TS Analyzer (`packages/analyzer`) + Safe Test Dataset (`~30` cases):** Static wording & URL rules, weighted scoring (`0–100`), combination boost, Low/Medium/High bands, credential redaction, URL defanging, zero network I/O.
2. **Web Analyzer (`/`) & Result Page (`/result/[id]`):** Textarea, Load Sample 1 & 2 buttons, optional pre-guess, persistent safety banner, inline highlighted excerpts, score breakdown, "0 external requests" safety proof box, safe next steps by band, and extension download/load instructions.
3. **Supabase Postgres Storage:** Server-side only via `SUPABASE_SERVICE_ROLE_KEY`; stores only redacted + defanged excerpts (`<= 200` chars) and indicator summaries.
4. **JWT-Protected Trainer Dashboard (`/login`, `/admin`):** `jose` + `bcryptjs` httpOnly cookie auth, middleware + API route checks, KPI tiles, charts from SQL views, filtered submissions table + detail drawer.
5. **No-Fetch Proof & Tests:** ESLint no-network rule on `packages/analyzer`, `withNetworkBlocked()` runtime guard returning `externalRequests: 0`, Vitest unit/API/no-network/manifest tests.
6. **Thin Chrome Extension (`extension/`):** MV3 popup + full report page, local analysis using `packages/analyzer`, `storage` permission only, zip download + Load-unpacked steps.
7. **Deployment:** Live Next.js app on Vercel + hosted Supabase Postgres.

### P1 (Only After P0 Is Deployed)
- Extension opt-in sync (`POST /api/ingest`, default OFF) & right-click "Analyze with PhishShield" (`contextMenus`)
- `/practice` Spot the Phish mode (5 dataset items)
- `/dataset` Transparency page (dataset + accuracy/FP/FN report)
- CSV export (`GET /api/admin/export.csv` with formula-injection guard)

### P2 (Cut First If Time Slips)
- `/learn` phishing guide page
- Participant accounts / personal history

## 5. Non-Negotiable Safety & Language Rules
- **Never fetch or execute** submitted URLs or files.
- **Never collect or store** raw messages or real credentials (redact `password:`, OTP/PINs, Luhn card numbers).
- **Never claim certainty:** No probability %, no `"safe"`, `"clean"`, `"verified"`, or `"malicious"` verdicts.
