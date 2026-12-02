# Data Schema (`schema.md`)

## 1. Analyzer Domain Types (`packages/analyzer`)
```ts
export type Severity = 'low' | 'medium' | 'high';
export type RiskBand = 'low' | 'medium' | 'high';
export type InputType = 'text' | 'url';
export type LearnerGuess = 'phishing' | 'legitimate' | 'unsure';
export type Outcome = 'match' | 'miss' | 'unsure';

export interface RuleSpan {
  start: number;
  end: number;
}

export interface TriggeredRule {
  id: string;
  category: 'wording' | 'url' | 'attachment' | 'combination';
  severity: Severity;
  points: number;
  title: string;
  explanation: string;
  evidence: string;
  span?: RuleSpan;
}

export interface AnalysisResult {
  inputType: InputType;
  score: number;              // 0–100 capped
  riskBand: RiskBand;         // low 0-29, medium 30-59, high 60-100
  signalsCount: number;       // independent warning signs
  indicators: TriggeredRule[];
  redactedText: string;       // full redacted + defanged text for immediate result view
  excerpt: string;            // max 200 chars redacted + defanged for DB storage
  hadRedactions: boolean;
  redactionReasons: string[];
  externalRequests: 0;        // guaranteed 0
}
```

## 2. Postgres Schema (`supabase/schema.sql`)
- **`users`**: `id (uuid PK)`, `email (text unique)`, `password_hash (text)`, `role ('trainer'|'participant')`, `created_at`.
- **`submissions`**: `id (uuid PK)`, `created_at`, `source ('web'|'extension')`, `input_type ('text'|'url')`, `excerpt (text, <=200 chars redacted+defanged)`, `risk_band ('low'|'medium'|'high')`, `score (0..100)`, `signals_count`, `indicators (jsonb)`, `learner_guess`, `outcome ('match'|'miss'|'unsure')`, `client_id`.
- **`practice_results`**: `id (uuid PK)`, `created_at`, `item_id`, `learner_label`, `correct (boolean)`, `client_id`.

## 3. SQL Views (Dashboard Aggregates)
- `v_band_counts`: `(risk_band, n)`
- `v_daily_counts`: `(day, risk_band, n)`
- `v_top_indicators`: `(rule_id, category, n)`
- `v_outcomes`: `(outcome, n)`

## 4. Row Level Security
RLS enabled on `users`, `submissions`, `practice_results`; `revoke all on all tables in schema public from anon, authenticated;` so only the Next.js server (using `SUPABASE_SERVICE_ROLE_KEY`) can read/write.
