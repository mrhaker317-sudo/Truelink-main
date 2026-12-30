import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { deleteUserLink, updateUserLink } from '@/lib/data-store';
import { updateLinkSchema } from '@/lib/validators';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: 'Invalid link ID.' }, { status: 400 });
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = updateLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid update payload.' },
        { status: 400 }
      );
    }

    const updated = await updateUserLink(user.id, id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Link not found.' }, { status: 404 });
    }

    return NextResponse.json({ link: updated });
  } catch (err) {
    console.error('[links/PATCH]', err);
    return NextResponse.json(
      { error: 'Unable to update link.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: 'Invalid link ID.' }, { status: 400 });
  }

  try {
    const deleted = await deleteUserLink(user.id, id);
    if (!deleted) {
      return NextResponse.json({ error: 'Link not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('[links/DELETE]', err);
    return NextResponse.json(
      { error: 'Unable to delete link.' },
      { status: 500 }
    );
  }
}
