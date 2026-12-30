import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { updateUserProfile } from '@/lib/data-store';
import { updateProfileSchema } from '@/lib/validators';

export async function PATCH(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' },
        { status: 400 }
      );
    }

    const updated = await updateUserProfile(user.id, parsed.data);
    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error('[profile/PATCH]', err);
    return NextResponse.json(
      { error: 'Unable to update profile.' },
      { status: 500 }
    );
  }
}
