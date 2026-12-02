import { NextResponse } from 'next/server';
import { z } from 'zod';
import { computeOutcome, defangText, makeExcerpt, redactSecrets } from '@phishshield/analyzer';
import { insertSubmission } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const ingestSchema = z.object({
  inputType: z.enum(['text', 'url']),
  excerpt: z.string().trim().min(1).max(200),
  riskBand: z.enum(['low', 'medium', 'high']),
  score: z.number().int().min(0).max(100),
  signalsCount: z.number().int().min(0).max(50),
  indicators: z
    .array(
      z.object({
        id: z.string().max(64),
        category: z.enum(['wording', 'url', 'attachment', 'combination']),
        severity: z.enum(['low', 'medium', 'high']),
        points: z.number().int().min(0).max(100),
        title: z.string().max(120),
        explanation: z.string().max(300),
        evidence: z.string().max(200),
      })
    )
    .max(30),
  learnerGuess: z.enum(['phishing', 'legitimate', 'unsure']).optional().nullable(),
  clientId: z.string().max(64).optional().nullable(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  if (!checkRateLimit(`ingest:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = ingestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid payload.' }, { status: 400 });
  }

  const d = parsed.data;
  const redaction = redactSecrets(d.excerpt);
  const safeExcerpt = makeExcerpt(defangText(redaction.redacted), 200);
  const outcome = computeOutcome(d.learnerGuess, d.riskBand);

  const record = await insertSubmission({
    source: 'extension',
    analysis: {
      inputType: d.inputType,
      score: d.score,
      riskBand: d.riskBand,
      signalsCount: d.signalsCount,
      indicators: d.indicators,
      redactedText: safeExcerpt,
      excerpt: safeExcerpt,
      hadRedactions: redaction.hadRedactions,
      redactionReasons: redaction.reasons,
      externalRequests: 0,
    },
    learnerGuess: d.learnerGuess ?? null,
    outcome,
    clientId: d.clientId ?? null,
  });

  return NextResponse.json({ id: record.id, ok: true });
}
