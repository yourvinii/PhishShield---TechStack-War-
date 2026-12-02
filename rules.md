# AI Guardrails & Project Rules (`rules.md`)

1. **No-Fetch Guarantee (Critical):**
   - `packages/analyzer` MUST NOT import `http`, `https`, `net`, `dns`, `axios`, `node-fetch`, or call `fetch`. Enforce via ESLint.
   - API `/api/analyze` MUST run analysis inside `withNetworkBlocked()` and return `externalRequests: 0`.
2. **Untrusted Input & Credential Redaction:**
   - Validate all API inputs with `zod` (max 5,000 chars for `/api/analyze`, strip control chars, text only, no file uploads).
   - Redact `password: ...`, OTP/PINs, and Luhn-valid card numbers before storing or displaying.
   - Never store raw messages; store only `excerpt` (redacted + defanged, max 200 chars).
   - Defang URLs (`hxxp://`, `example[.]test`) and render all user text as escaped text (never `dangerouslySetInnerHTML`).
3. **Explainable, Non-Deterministic Language:**
   - Never output probability percentages or confidence scores.
   - Never use `"safe"`, `"clean"`, `"verified"`, or `"malicious"` as verdicts. Use cautious language (e.g., *"Few warning signs found. This does not guarantee the message is safe."*).
4. **Auth & Data Access:**
   - Browser and Chrome extension NEVER talk to Supabase directly.
   - All `/api/admin/*` and `/admin` routes MUST verify the `httpOnly` JWT cookie (`role === 'trainer'`).
   - Never commit `.env` or secrets; only `.env.example`.
5. **Visual & Code Craft:**
   - Reference `animejs.com` (Anime.js v4), `ui.watermelon.sh` (clean Tailwind v4 composable UI), and `animos.app` (calm dark studio polish).
   - Commit to git after every milestone and verify tests pass before moving on.
   - Do not claim any unbought tech packs in `README.md`.
