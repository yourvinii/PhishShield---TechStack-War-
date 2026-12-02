import { NextResponse } from 'next/server';
import type { InputType, RiskBand } from '@phishshield/analyzer';
import { getServerSession } from '@/lib/auth';
import { listSubmissions } from '@/lib/db';

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'trainer') {
    return NextResponse.json({ error: 'Trainer role required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const band = searchParams.get('band') as RiskBand | null;
  const source = searchParams.get('source') as 'web' | 'extension' | null;
  const inputType = searchParams.get('inputType') as InputType | null;

  const rows = await listSubmissions({
    band: band && ['low', 'medium', 'high'].includes(band) ? band : undefined,
    source: source && ['web', 'extension'].includes(source) ? source : undefined,
    inputType: inputType && ['text', 'url'].includes(inputType) ? inputType : undefined,
    limit: 100,
  });

  return NextResponse.json({ submissions: rows });
}
