import { NextResponse } from 'next/server';
import { z } from 'zod';
import { insertPracticeResult } from '@/lib/db';

const practiceSchema = z.object({
  itemId: z.string().min(1).max(64),
  learnerLabel: z.enum(['phishing', 'legitimate', 'unsure']),
  correct: z.boolean(),
  clientId: z.string().max(64).optional().nullable(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = practiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid practice payload.' }, { status: 400 });
  }

  await insertPracticeResult(parsed.data);
  return NextResponse.json({ ok: true });
}
