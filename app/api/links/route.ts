import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { createShortLink, listUserLinks } from '@/lib/data-store';
import { createLinkSchema } from '@/lib/validators';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const links = await listUserLinks(user.id);
    return NextResponse.json({ links });
  } catch (err) {
    console.error('[links/GET]', err);
    return NextResponse.json(
      { error: 'Unable to load your links.' },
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
    const parsed = createLinkSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid URL.' },
        { status: 400 }
      );
    }

    const link = await createShortLink({
      userId: user.id,
      originalUrl: parsed.data.originalUrl,
      title: parsed.data.title,
    });

    return NextResponse.json({ link }, { status: 201 });
  } catch (err) {
    console.error('[links/POST]', err);
    return NextResponse.json(
      { error: 'Unable to create short link. Please try again.' },
      { status: 500 }
    );
  }
}
