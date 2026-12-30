import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getDashboardSummary } from '@/lib/data-store';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const summary = await getDashboardSummary(user.id);
    return NextResponse.json({ summary });
  } catch (err) {
    console.error('[dashboard/summary]', err);
    return NextResponse.json(
      { error: 'Unable to load dashboard summary.' },
      { status: 500 }
    );
  }
}
