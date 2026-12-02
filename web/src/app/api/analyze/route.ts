import { NextResponse } from 'next/server';
import { z } from 'zod';
import { analyzeInput, computeOutcome } from '@phishshield/analyzer';
import { insertSubmission } from '@/lib/db';
import { withNetworkBlocked } from '@/lib/network-guard';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const analyzeSchema = z.object({
  input: z.string().trim().min(1, 'Please paste a message or URL to analyze.').max(5000, 'Input must be 5,000 characters or fewer.'),
  learnerGuess: z.enum(['phishing', 'legitimate', 'unsure']).optional().nullable(),
  clientId: z.string().max(64).optional().nullable(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  if (!checkRateLimit(`analyze:${ip}`, 40, 60_000)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait a moment before analyzing again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = analyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid input.' },
      { status: 400 }
    );
  }

  const { input, learnerGuess, clientId } = parsed.data;

  // Run static analysis synchronously with outbound fetch blocked
  const { result: analysis, externalRequests } = withNetworkBlocked(() => analyzeInput(input));
  const outcome = computeOutcome(learnerGuess, analysis.riskBand);

  const record = await insertSubmission({
    source: 'web',
    analysis: { ...analysis, externalRequests },
    learnerGuess: learnerGuess ?? null,
    outcome,
    clientId: clientId ?? null,
  });

  return NextResponse.json({
    id: record.id,
    record,
    analysis: { ...analysis, externalRequests },
  });
}
