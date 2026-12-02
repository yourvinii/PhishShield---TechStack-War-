# User Journey — Screens & Navigation

## 1. Participant Flow (Web)
1. **Home / Analyzer (`/`)**
   - Sees persistent safety banner: *"Nothing you paste is opened, visited or run. Don't paste passwords, OTPs or card numbers."*
   - Pastes suspicious text or URL, OR clicks **Load Sample 1 (High Risk)** / **Load Sample 2 (Low Risk)**.
   - Optionally selects a pre-guess (`Phishing` / `Looks legitimate` / `Not sure`).
   - Clicks **Analyze** → `POST /api/analyze` → redirects to `/result/[id]`.
   - Also sees **"Get the Chrome Extension"** section with zip download + Load-unpacked steps.
2. **Result Page (`/result/[id]`)**
   - **Risk Band & Score:** Low (0–29), Medium (30–59), High (60–100) + number of independent warning signs (no probability %).
   - **Redaction Notice (if triggered):** Warns if a secret/OTP/card was stripped.
   - **Inline Highlighted Message:** Escaped, defanged excerpt with color-coded spans tied to specific rules.
   - **Score Breakdown:** Per-rule points (`Urgency +15, OTP request +25...`) + combination boost.
   - **Your Guess vs. Our Assessment:** Shown if pre-guess was provided, with a short learning note.
   - **What We Checked / Could Not Check + Safety Proof Box:** `"0 external requests were made. Submitted links were analysed as text only."`
   - **Safe Next Steps:** Actionable guidance by band + **Copy report summary** (defanged) button.

## 2. Participant Flow (Chrome Extension — MV3)
1. Opens popup → pastes text or clicks **Load Sample 1 / 2** → optional pre-guess → clicks **Analyze** (runs 100% locally via `packages/analyzer`).
2. Views compact result (band, top reasons, next steps, safety line).
3. Clicks **Open full report** → opens extension `report.html` tab with full highlighting & breakdown.
4. *(P1)* Optional toggle **"Share results with my trainer"** (default OFF) sends redacted summary to `/api/ingest`.

## 3. Trainer Flow
1. Navigates to `/admin` → redirected to `/login` if unauthenticated.
2. **Login (`/login`):** Enters trainer email + password (`trainer@demo.test`) → `POST /api/auth/login` sets `httpOnly` JWT cookie → redirects to `/admin`.
3. **Trainer Dashboard (`/admin`):**
   - Views KPI tiles (Total Submissions, % per Band, Text vs URL, Learner Guess Accuracy).
   - Inspects charts (Submissions over time, Band distribution, Top triggered indicators, Outcomes match/miss).
   - Filters submissions table (band, source, input type) and clicks a row to open the **Detail Drawer** (redacted excerpt + triggered rules).
   - *(P1)* Exports sanitized CSV.

## 4. Secondary Flows (P1 / P2)
- `/practice` *(P1)*: Spot the Phish — 5 dataset items, learner labels each, sees analyzer reasoning.
- `/dataset` *(P1)*: Transparency — browses `test_cases.json` + accuracy/FP/FN metrics.
- `/learn` *(P2)*: Quick visual guide to common phishing signs.
