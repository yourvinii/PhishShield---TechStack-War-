create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  role text not null check (role in ('trainer','participant')),
  created_at timestamptz not null default now()
);

create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null default 'web' check (source in ('web','extension')),
  input_type text not null check (input_type in ('text','url')),
  excerpt text not null,
  risk_band text not null check (risk_band in ('low','medium','high')),
  score int not null check (score between 0 and 100),
  signals_count int not null default 0,
  indicators jsonb not null default '[]',
  learner_guess text check (learner_guess in ('phishing','legitimate','unsure')),
  outcome text check (outcome in ('match','miss','unsure')),
  client_id text
);
create index if not exists idx_submissions_created_at on submissions (created_at);
create index if not exists idx_submissions_risk_band on submissions (risk_band);

create table if not exists practice_results (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  item_id text not null,
  learner_label text not null check (learner_label in ('phishing','legitimate','unsure')),
  correct boolean not null,
  client_id text
);

create or replace view v_band_counts as
  select risk_band, count(*)::int as n from submissions group by 1;

create or replace view v_daily_counts as
  select date_trunc('day', created_at)::date as day, risk_band, count(*)::int as n
  from submissions group by 1, 2 order by 1;

create or replace view v_top_indicators as
  select i->>'id' as rule_id, i->>'category' as category, count(*)::int as n
  from submissions s, jsonb_array_elements(s.indicators) i group by 1, 2 order by n desc;

create or replace view v_outcomes as
  select outcome, count(*)::int as n from submissions where outcome is not null group by 1;

-- Lock everything down: only the server (service role) may read or write.
alter table users enable row level security;
alter table submissions enable row level security;
alter table practice_results enable row level security;
revoke all on all tables in schema public from anon, authenticated;
