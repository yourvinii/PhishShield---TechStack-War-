import { NextResponse } from 'next/server';
import { getSubmissionById } from '@/lib/db';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: 'Invalid submission ID.' }, { status: 400 });
  }

  const found = await getSubmissionById(id);
  if (!found) {
    return NextResponse.json({ error: 'Result not found.' }, { status: 404 });
  }

  return NextResponse.json(found);
}
