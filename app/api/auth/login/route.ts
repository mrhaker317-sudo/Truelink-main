import { NextRequest, NextResponse } from 'next/server';
import { signSessionToken, verifyPassword } from '@/lib/auth';
import {
  ensureUserFromSupabase,
  findLocalUserByEmail,
} from '@/lib/data-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid login details.' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user || !data.session) {
        return NextResponse.json(
          { error: 'Invalid email or password.' },
          { status: 401 }
        );
      }

      const displayName =
        (typeof data.user.user_metadata?.name === 'string' &&
          data.user.user_metadata.name) ||
        email.split('@')[0];
      const user = await ensureUserFromSupabase(
        data.user.id,
        email,
        displayName
      );
      return NextResponse.json({
        user,
        token: data.session.access_token,
      });
    }

    const stored = await findLocalUserByEmail(email);
    if (!stored || !stored.passwordHash) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, stored.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const { passwordHash: _omit, ...publicUser } = stored;
    void _omit;
    const token = signSessionToken(publicUser);
    return NextResponse.json({ user: publicUser, token });
  } catch (err) {
    console.error('[auth/login]', err);
    return NextResponse.json(
      { error: 'Unable to sign in right now. Please try again.' },
      { status: 500 }
    );
  }
}
