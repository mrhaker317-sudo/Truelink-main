import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, signSessionToken } from '@/lib/auth';
import {
  createLocalUser,
  ensureUserFromSupabase,
} from '@/lib/data-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { signupSchema } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? 'Invalid sign-up details.',
        },
        { status: 400 }
      );
    }

    const { name, email, password, referralCode } = parsed.data;

    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, referralCode: referralCode ?? null },
        },
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message ?? 'Could not create account.' },
          { status: 400 }
        );
      }

      const user = await ensureUserFromSupabase(data.user.id, email, name);
      return NextResponse.json(
        {
          user,
          token: data.session?.access_token ?? null,
          requiresEmailConfirmation: !data.session,
        },
        { status: 201 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await createLocalUser({
      name,
      email,
      passwordHash,
      referredByCode: referralCode,
    });
    const token = signSessionToken(user);

    return NextResponse.json({ user, token }, { status: 201 });
  } catch (err) {
    if ((err as Error).message === 'EMAIL_EXISTS') {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }
    console.error('[auth/signup]', err);
    return NextResponse.json(
      { error: 'Unable to complete registration. Please try again.' },
      { status: 500 }
    );
  }
}
