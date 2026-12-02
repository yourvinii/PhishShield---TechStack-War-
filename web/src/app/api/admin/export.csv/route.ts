import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { listSubmissions } from '@/lib/db';

function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  // Guard against CSV formula injection (=, +, -, @, tab, CR)
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'trainer') {
    return NextResponse.json({ error: 'Trainer role required' }, { status: 403 });
  }

  const rows = await listSubmissions({ limit: 500 });
  const header = [
    'id',
    'created_at',
    'source',
    'input_type',
    'risk_band',
    'score',
    'signals_count',
    'learner_guess',
    'outcome',
    'excerpt',
  ].join(',');

  const lines = rows.map((r) =>
    [
      sanitizeCsvCell(r.id),
      sanitizeCsvCell(r.created_at),
      sanitizeCsvCell(r.source),
      sanitizeCsvCell(r.input_type),
      sanitizeCsvCell(r.risk_band),
      sanitizeCsvCell(r.score),
      sanitizeCsvCell(r.signals_count),
      sanitizeCsvCell(r.learner_guess ?? ''),
      sanitizeCsvCell(r.outcome ?? ''),
      sanitizeCsvCell(r.excerpt),
    ].join(',')
  );

  const csv = [header, ...lines].join('\n');
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="phishshield-submissions.csv"',
    },
  });
}
