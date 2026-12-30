import crypto from 'crypto';
import { z } from 'zod';

const BASE62_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function generateShortCode(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += BASE62_ALPHABET[bytes[i] % BASE62_ALPHABET.length];
  }
  return result;
}

export function generateReferralCode(length = 8): string {
  return generateShortCode(length).toUpperCase();
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    if (!parsed.hostname || parsed.hostname.length < 2) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const MINIMUM_WITHDRAWAL: Record<'BKASH' | 'NAGAD' | 'USDT', number> = {
  BKASH: 2,
  NAGAD: 2,
  USDT: 5,
};

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name must be under 80 characters.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128),
  referralCode: z.string().trim().max(12).optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(160),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const createLinkSchema = z.object({
  originalUrl: z
    .string()
    .trim()
    .min(1, 'Destination URL is required.')
    .max(2048, 'URL is too long.')
    .refine(isSafeHttpUrl, {
      message: 'URL must start with https:// or http:// and use a valid domain.',
    }),
  title: z.string().trim().max(160, 'Title must be under 160 characters.').optional(),
});

export const updateLinkSchema = z.object({
  isActive: z.boolean().optional(),
  title: z.string().trim().max(160).optional(),
});

export const withdrawalSchema = z
  .object({
    amount: z
      .number({ error: 'Enter a valid numeric amount.' })
      .finite()
      .positive('Amount must be greater than zero.')
      .max(100000, 'Amount exceeds single request limit.'),
    method: z.enum(['BKASH', 'NAGAD', 'USDT']),
    accountInfo: z
      .string()
      .trim()
      .min(6, 'Enter a valid wallet number or TRC20 address.')
      .max(160),
  })
  .superRefine((data, ctx) => {
    const min = MINIMUM_WITHDRAWAL[data.method];
    if (data.amount < min) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amount'],
        message: `Minimum withdrawal for ${data.method} is $${min.toFixed(2)}.`,
      });
    }
    if (data.method === 'BKASH' || data.method === 'NAGAD') {
      if (!/^(\+?88)?01[3-9]\d{8}$/.test(data.accountInfo.replace(/\s|-/g, ''))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['accountInfo'],
          message: `Enter a valid 11-digit ${data.method === 'BKASH' ? 'bKash' : 'Nagad'} number (e.g., 017XXXXXXXX).`,
        });
      }
    } else if (data.method === 'USDT') {
      if (!/^T[A-Za-z1-9]{33}$/.test(data.accountInfo)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['accountInfo'],
          message: 'Enter a valid USDT TRC20 wallet address (starts with T, 34 characters).',
        });
      }
    }
  });

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  defaultMethod: z.enum(['BKASH', 'NAGAD', 'USDT']).nullable().optional(),
  defaultAccount: z.string().trim().max(160).nullable().optional(),
});
