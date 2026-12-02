import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { getAdminSummary } from '@/lib/db';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'trainer') {
    return NextResponse.json({ error: 'Trainer role required' }, { status: 403 });
  }

  const summary = await getAdminSummary();
  return NextResponse.json(summary);
}
