import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { createSupabaseServerClient } from './supabase/server';
import { ensureUserFromSupabase, getUserById } from './data-store';
import type { UserProfile } from './types';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const globalForAuth = globalThis as unknown as {
  __linkmintSessionSecret?: string;
};

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  if (!globalForAuth.__linkmintSessionSecret) {
    globalForAuth.__linkmintSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForAuth.__linkmintSessionSecret;
}

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err) return reject(err);
      resolve(`${salt}:${derived.toString('hex')}`);
    });
  });
}

export function verifyPassword(password: string, stored: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = stored.split(':');
    if (parts.length !== 2) return resolve(false);
    const [salt, expectedHex] = parts;
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err) return resolve(false);
      const expected = Buffer.from(expectedHex, 'hex');
      if (expected.length !== derived.length) return resolve(false);
      resolve(crypto.timingSafeEqual(expected, derived));
    });
  });
}

interface SessionPayload {
  sub: string;
  email: string;
  exp: number;
}

export function signSessionToken(user: Pick<UserProfile, 'id' | 'email'>): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expected);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;

    if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export async function getAuthenticatedUser(
  req: NextRequest
): Promise<UserProfile | null> {
  // 1. If Supabase Auth is configured, verify via Supabase SSR session or Bearer JWT
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const bearer = extractBearerToken(req);
    const { data, error } = bearer
      ? await supabase.auth.getUser(bearer)
      : await supabase.auth.getUser();

    if (!error && data.user && data.user.email) {
      const displayName =
        (typeof data.user.user_metadata?.name === 'string' &&
          data.user.user_metadata.name) ||
        data.user.email.split('@')[0];
      return ensureUserFromSupabase(data.user.id, data.user.email, displayName);
    }
    return null;
  }

  // 2. Fallback preview mode: verify signed Authorization Bearer token
  const token = extractBearerToken(req);
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  return getUserById(payload.sub);
}
