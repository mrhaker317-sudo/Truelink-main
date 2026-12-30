import { NextResponse } from 'next/server';
import { listCpmRates } from '@/lib/data-store';

export async function GET() {
  try {
    const rates = await listCpmRates();
    return NextResponse.json({ rates });
  } catch (err) {
    console.error('[rates/GET]', err);
    return NextResponse.json(
      { error: 'Unable to load CPM rates.' },
      { status: 500 }
    );
  }
}
