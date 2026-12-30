import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  createWithdrawalRequest,
  listUserWithdrawals,
} from '@/lib/data-store';
import { withdrawalSchema } from '@/lib/validators';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const withdrawals = await listUserWithdrawals(user.id);
    return NextResponse.json({
      withdrawals,
      balance: user.balance,
      pendingBalance: user.pendingBalance,
      totalEarned: user.totalEarned,
    });
  } catch (err) {
    console.error('[withdrawals/GET]', err);
    return NextResponse.json(
      { error: 'Unable to load withdrawal history.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = withdrawalSchema.safeParse({
      amount: typeof body?.amount === 'string' ? Number(body.amount) : body?.amount,
      method: body?.method,
      accountInfo: body?.accountInfo,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Invalid withdrawal request.',
        },
        { status: 400 }
      );
    }

    const result = await createWithdrawalRequest({
      userId: user.id,
      amount: parsed.data.amount,
      method: parsed.data.method,
      accountInfo: parsed.data.accountInfo,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if ((err as Error).message === 'INSUFFICIENT_BALANCE') {
      return NextResponse.json(
        { error: 'Insufficient available balance for this withdrawal.' },
        { status: 400 }
      );
    }
    console.error('[withdrawals/POST]', err);
    return NextResponse.json(
      { error: 'Unable to submit withdrawal request.' },
      { status: 500 }
    );
  }
}
