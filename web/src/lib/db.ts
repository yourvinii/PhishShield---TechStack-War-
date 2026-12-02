import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type {
  AnalysisResult,
  InputType,
  LearnerGuess,
  Outcome,
  RiskBand,
  TriggeredRule,
} from '@phishshield/analyzer';

export interface SubmissionRecord {
  id: string;
  created_at: string;
  source: 'web' | 'extension';
  input_type: InputType;
  excerpt: string;
  risk_band: RiskBand;
  score: number;
  signals_count: number;
  indicators: TriggeredRule[];
  learner_guess: LearnerGuess | null;
  outcome: Outcome | null;
  client_id: string | null;
}

export interface StoredFullResult {
  record: SubmissionRecord;
  analysis: AnalysisResult;
}

// Short-lived in-memory cache so /result/[id] shows full redactedText + spans right after submit,
// while DB only ever stores the <= 200 char redacted+defanged excerpt.
const fullResultCache = new Map<string, AnalysisResult>();

function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || url.includes('your-project')) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

// In-memory fallback store when Supabase env vars are not yet configured
const fallbackSubmissions: SubmissionRecord[] = [
  {
    id: 'demo-seed-1',
    created_at: new Date(Date.now() - 86400_000 * 2).toISOString(),
    source: 'web',
    input_type: 'text',
    excerpt: 'URGENT: IT Help Desk notice — your university portal account will be suspended within 24 hours. Verify password: [REDACTED] at hxxp://secure-login[.]univ-portal[.]example[.]test/verify',
    risk_band: 'high',
    score: 100,
    signals_count: 5,
    indicators: [
      { id: 'wording_urgency', category: 'wording', severity: 'high', points: 20, title: 'Urgency or artificial deadline', explanation: 'Pressures immediate action.', evidence: 'within 24 hours' },
      { id: 'wording_credentials', category: 'wording', severity: 'high', points: 25, title: 'Request for credentials or OTP', explanation: 'Asks for password.', evidence: 'password' },
      { id: 'url_non_https', category: 'url', severity: 'medium', points: 15, title: 'Unencrypted HTTP link', explanation: 'Uses plain HTTP.', evidence: 'hxxp://...' },
    ],
    learner_guess: 'phishing',
    outcome: 'match',
    client_id: 'seed-1',
  },
  {
    id: 'demo-seed-2',
    created_at: new Date(Date.now() - 86400_000 * 2 + 3600_000).toISOString(),
    source: 'web',
    input_type: 'text',
    excerpt: 'Library notice: Your borrowed textbook is due this Friday. View schedule at hxxps://library[.]example[.]com/schedule',
    risk_band: 'low',
    score: 0,
    signals_count: 0,
    indicators: [],
    learner_guess: 'legitimate',
    outcome: 'match',
    client_id: 'seed-2',
  },
  {
    id: 'demo-seed-3',
    created_at: new Date(Date.now() - 86400_000).toISOString(),
    source: 'extension',
    input_type: 'url',
    excerpt: 'hxxps://paypa1-secure-billing[.]example[.]test/update',
    risk_band: 'medium',
    score: 55,
    signals_count: 3,
    indicators: [
      { id: 'url_lookalike_brand', category: 'url', severity: 'high', points: 30, title: 'Lookalike domain spelling', explanation: 'Resembles paypal.', evidence: 'paypa1' },
      { id: 'url_auth_path', category: 'url', severity: 'medium', points: 15, title: 'Credential/verification keywords in URL path', explanation: 'Targets update.', evidence: '/update' },
    ],
    learner_guess: 'legitimate',
    outcome: 'miss',
    client_id: 'seed-3',
  },
  {
    id: 'demo-seed-4',
    created_at: new Date(Date.now() - 3600_000 * 5).toISOString(),
    source: 'web',
    input_type: 'url',
    excerpt: 'hxxp://192[.]168[.]1[.]50/login/verify-account',
    risk_band: 'high',
    score: 85,
    signals_count: 4,
    indicators: [
      { id: 'url_ip_host', category: 'url', severity: 'high', points: 30, title: 'Raw IP address instead of domain name', explanation: 'Uses IP host.', evidence: '192.168.1.50' },
      { id: 'url_non_https', category: 'url', severity: 'medium', points: 15, title: 'Unencrypted HTTP link', explanation: 'Plain HTTP.', evidence: 'hxxp://' },
    ],
    learner_guess: 'unsure',
    outcome: 'unsure',
    client_id: 'seed-4',
  },
];

export async function insertSubmission(params: {
  source: 'web' | 'extension';
  analysis: AnalysisResult;
  learnerGuess: LearnerGuess | null;
  outcome: Outcome | null;
  clientId?: string | null;
}): Promise<SubmissionRecord> {
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();
  const compactIndicators = params.analysis.indicators.map((i) => ({
    id: i.id,
    category: i.category,
    severity: i.severity,
    points: i.points,
    title: i.title,
    explanation: i.explanation,
    evidence: i.evidence,
    span: i.span,
  }));

  const record: SubmissionRecord = {
    id,
    created_at,
    source: params.source,
    input_type: params.analysis.inputType,
    excerpt: params.analysis.excerpt,
    risk_band: params.analysis.riskBand,
    score: params.analysis.score,
    signals_count: params.analysis.signalsCount,
    indicators: compactIndicators,
    learner_guess: params.learnerGuess,
    outcome: params.outcome,
    client_id: params.clientId ?? null,
  };

  fullResultCache.set(id, params.analysis);

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('submissions')
      .insert({
        id,
        created_at,
        source: record.source,
        input_type: record.input_type,
        excerpt: record.excerpt,
        risk_band: record.risk_band,
        score: record.score,
        signals_count: record.signals_count,
        indicators: compactIndicators,
        learner_guess: record.learner_guess,
        outcome: record.outcome,
        client_id: record.client_id,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
    return data as SubmissionRecord;
  }

  fallbackSubmissions.unshift(record);
  return record;
}

export async function getSubmissionById(id: string): Promise<StoredFullResult | null> {
  let record: SubmissionRecord | null = null;
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('submissions').select('*').eq('id', id).maybeSingle();
    if (!error && data) {
      record = data as SubmissionRecord;
    }
  } else {
    record = fallbackSubmissions.find((s) => s.id === id) ?? null;
  }

  if (!record) return null;

  const cached = fullResultCache.get(id);
  const analysis: AnalysisResult = cached ?? {
    inputType: record.input_type,
    score: record.score,
    riskBand: record.risk_band,
    signalsCount: record.signals_count,
    indicators: record.indicators ?? [],
    redactedText: record.excerpt,
    excerpt: record.excerpt,
    hadRedactions: record.excerpt.includes('[REDACTED'),
    redactionReasons: record.excerpt.includes('[REDACTED') ? ['sensitive token'] : [],
    externalRequests: 0,
  };

  return { record, analysis };
}

export async function authenticateTrainer(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const sb = getSupabase();

  if (sb) {
    const { data: user } = await sb
      .from('users')
      .select('id, email, password_hash, role')
      .eq('email', normalized)
      .maybeSingle();

    if (user) {
      const ok = await bcrypt.compare(password, user.password_hash);
      if (!ok) return null;
      return { id: user.id as string, email: user.email as string, role: user.role as 'trainer' | 'participant' };
    }
  }

  // Fallback demo trainer check (matches env TRAINER_SEED_PASSWORD or default TrainerDemo2026!)
  const seedPassword = process.env.TRAINER_SEED_PASSWORD || 'TrainerDemo2026!';
  if (normalized === 'trainer@demo.test' && password === seedPassword) {
    return { id: 'seed-trainer-1', email: 'trainer@demo.test', role: 'trainer' as const };
  }

  return null;
}

export interface AdminSummary {
  totalSubmissions: number;
  bandCounts: { risk_band: RiskBand; n: number }[];
  dailyCounts: { day: string; risk_band: RiskBand; n: number }[];
  topIndicators: { rule_id: string; category: string; n: number }[];
  outcomes: { outcome: Outcome; n: number }[];
  textVsUrl: { text: number; url: number };
  usingSupabase: boolean;
}

export async function getAdminSummary(): Promise<AdminSummary> {
  const sb = getSupabase();

  if (sb) {
    const [bandsRes, dailyRes, topRes, outcomesRes, typesRes] = await Promise.all([
      sb.from('v_band_counts').select('*'),
      sb.from('v_daily_counts').select('*'),
      sb.from('v_top_indicators').select('*').limit(8),
      sb.from('v_outcomes').select('*'),
      sb.from('submissions').select('input_type'),
    ]);

    const bandCounts = (bandsRes.data ?? []) as { risk_band: RiskBand; n: number }[];
    const totalSubmissions = bandCounts.reduce((acc, row) => acc + row.n, 0);
    const types = (typesRes.data ?? []) as { input_type: InputType }[];
    const textCount = types.filter((t) => t.input_type === 'text').length;
    const urlCount = types.filter((t) => t.input_type === 'url').length;

    return {
      totalSubmissions,
      bandCounts,
      dailyCounts: (dailyRes.data ?? []) as { day: string; risk_band: RiskBand; n: number }[],
      topIndicators: (topRes.data ?? []) as { rule_id: string; category: string; n: number }[],
      outcomes: (outcomesRes.data ?? []) as { outcome: Outcome; n: number }[],
      textVsUrl: { text: textCount, url: urlCount },
      usingSupabase: true,
    };
  }

  // Fallback aggregation from in-memory submissions
  const bandMap = new Map<RiskBand, number>([['low', 0], ['medium', 0], ['high', 0]]);
  const dailyMap = new Map<string, number>();
  const indicatorMap = new Map<string, { category: string; n: number }>();
  const outcomeMap = new Map<Outcome, number>();
  let text = 0;
  let url = 0;

  for (const s of fallbackSubmissions) {
    bandMap.set(s.risk_band, (bandMap.get(s.risk_band) ?? 0) + 1);
    if (s.input_type === 'text') text++;
    else url++;

    const day = s.created_at.slice(0, 10);
    const dk = `${day}|${s.risk_band}`;
    dailyMap.set(dk, (dailyMap.get(dk) ?? 0) + 1);

    for (const ind of s.indicators ?? []) {
      const prev = indicatorMap.get(ind.id);
      indicatorMap.set(ind.id, { category: ind.category, n: (prev?.n ?? 0) + 1 });
    }
    if (s.outcome) {
      outcomeMap.set(s.outcome, (outcomeMap.get(s.outcome) ?? 0) + 1);
    }
  }

  return {
    totalSubmissions: fallbackSubmissions.length,
    bandCounts: Array.from(bandMap.entries()).map(([risk_band, n]) => ({ risk_band, n })),
    dailyCounts: Array.from(dailyMap.entries())
      .map(([k, n]) => {
        const [day, risk_band] = k.split('|') as [string, RiskBand];
        return { day, risk_band, n };
      })
      .sort((a, b) => a.day.localeCompare(b.day)),
    topIndicators: Array.from(indicatorMap.entries())
      .map(([rule_id, v]) => ({ rule_id, category: v.category, n: v.n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 8),
    outcomes: Array.from(outcomeMap.entries()).map(([outcome, n]) => ({ outcome, n })),
    textVsUrl: { text, url },
    usingSupabase: false,
  };
}

export async function listSubmissions(filters?: {
  band?: RiskBand;
  source?: 'web' | 'extension';
  inputType?: InputType;
  limit?: number;
}): Promise<SubmissionRecord[]> {
  const limit = filters?.limit ?? 100;
  const sb = getSupabase();

  if (sb) {
    let query = sb.from('submissions').select('*').order('created_at', { ascending: false }).limit(limit);
    if (filters?.band) query = query.eq('risk_band', filters.band);
    if (filters?.source) query = query.eq('source', filters.source);
    if (filters?.inputType) query = query.eq('input_type', filters.inputType);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as SubmissionRecord[];
  }

  return fallbackSubmissions
    .filter((s) => (!filters?.band || s.risk_band === filters.band))
    .filter((s) => (!filters?.source || s.source === filters.source))
    .filter((s) => (!filters?.inputType || s.input_type === filters.inputType))
    .slice(0, limit);
}

export async function insertPracticeResult(params: {
  itemId: string;
  learnerLabel: LearnerGuess;
  correct: boolean;
  clientId?: string | null;
}) {
  const sb = getSupabase();
  if (sb) {
    await sb.from('practice_results').insert({
      item_id: params.itemId,
      learner_label: params.learnerLabel,
      correct: params.correct,
      client_id: params.clientId ?? null,
    });
  }
}
