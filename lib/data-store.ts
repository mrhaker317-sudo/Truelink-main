import crypto from 'crypto';
import { prisma, isDatabaseConfigured } from './prisma';
import {
  cacheShortLink,
  getCachedShortLink,
  invalidateCachedShortLink,
} from './redis';
import {
  generateReferralCode,
  generateShortCode,
  MINIMUM_WITHDRAWAL,
} from './validators';
import type {
  CpmRateItem,
  DashboardSummary,
  ShortLink,
  UserProfile,
  WithdrawalItem,
  WithdrawalMethod,
} from './types';

interface StoredUser extends UserProfile {
  passwordHash?: string;
}

interface PreviewStore {
  users: Map<string, StoredUser>;
  usersByEmail: Map<string, string>;
  links: Map<string, ShortLink>;
  linksByCode: Map<string, string>;
  withdrawals: Map<string, WithdrawalItem>;
  cpmRates: CpmRateItem[];
}

const DEFAULT_CPM_RATES: CpmRateItem[] = [
  { id: 'cpm-us', countryCode: 'US', countryName: 'United States', ratePer1000: 14.5, isActive: true },
  { id: 'cpm-gb', countryCode: 'GB', countryName: 'United Kingdom', ratePer1000: 12.2, isActive: true },
  { id: 'cpm-ca', countryCode: 'CA', countryName: 'Canada', ratePer1000: 11.0, isActive: true },
  { id: 'cpm-au', countryCode: 'AU', countryName: 'Australia', ratePer1000: 10.4, isActive: true },
  { id: 'cpm-de', countryCode: 'DE', countryName: 'Germany', ratePer1000: 8.8, isActive: true },
  { id: 'cpm-bd', countryCode: 'BD', countryName: 'Bangladesh', ratePer1000: 3.6, isActive: true },
  { id: 'cpm-in', countryCode: 'IN', countryName: 'India', ratePer1000: 3.9, isActive: true },
  { id: 'cpm-ww', countryCode: 'WW', countryName: 'Worldwide (Default)', ratePer1000: 2.8, isActive: true },
];

const globalForStore = globalThis as unknown as {
  __linkmintStore?: PreviewStore;
};

function getStore(): PreviewStore {
  if (!globalForStore.__linkmintStore) {
    globalForStore.__linkmintStore = {
      users: new Map(),
      usersByEmail: new Map(),
      links: new Map(),
      linksByCode: new Map(),
      withdrawals: new Map(),
      cpmRates: [...DEFAULT_CPM_RATES],
    };
  }
  return globalForStore.__linkmintStore;
}

function toPublicUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    balance: u.balance,
    pendingBalance: u.pendingBalance,
    totalEarned: u.totalEarned,
    referralCode: u.referralCode,
    defaultMethod: u.defaultMethod,
    defaultAccount: u.defaultAccount,
    createdAt: u.createdAt,
  };
}

function mapPrismaUser(u: {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  balance: { toNumber: () => number } | number;
  pendingBalance: { toNumber: () => number } | number;
  totalEarned: { toNumber: () => number } | number;
  referralCode: string;
  defaultMethod: WithdrawalMethod | null;
  defaultAccount: string | null;
  createdAt: Date;
}): UserProfile {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    balance: Number(u.balance),
    pendingBalance: Number(u.pendingBalance),
    totalEarned: Number(u.totalEarned),
    referralCode: u.referralCode,
    defaultMethod: u.defaultMethod,
    defaultAccount: u.defaultAccount,
    createdAt: u.createdAt.toISOString(),
  };
}

function mapPrismaLink(l: {
  id: string;
  shortCode: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  clickCount: number;
  validClickCount: number;
  totalEarnings: { toNumber: () => number } | number;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}): ShortLink {
  return {
    id: l.id,
    shortCode: l.shortCode,
    originalUrl: l.originalUrl,
    title: l.title,
    isActive: l.isActive,
    clickCount: l.clickCount,
    validClickCount: l.validClickCount,
    totalEarnings: Number(l.totalEarnings),
    userId: l.userId,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
  };
}

function mapPrismaWithdrawal(w: {
  id: string;
  userId: string;
  amount: { toNumber: () => number } | number;
  method: WithdrawalMethod;
  accountInfo: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  transactionRef: string | null;
  adminNote: string | null;
  requestedAt: Date;
  processedAt: Date | null;
}): WithdrawalItem {
  return {
    id: w.id,
    userId: w.userId,
    amount: Number(w.amount),
    method: w.method,
    accountInfo: w.accountInfo,
    status: w.status,
    transactionRef: w.transactionRef,
    adminNote: w.adminNote,
    requestedAt: w.requestedAt.toISOString(),
    processedAt: w.processedAt ? w.processedAt.toISOString() : null,
  };
}

function seedPreviewUserAssets(store: PreviewStore, userId: string) {
  const now = Date.now();
  const starterLinks: Array<{
    shortCode: string;
    originalUrl: string;
    title: string;
    clickCount: number;
    validClickCount: number;
    totalEarnings: number;
    hoursAgo: number;
  }> = [
    {
      shortCode: 'Docs9X',
      originalUrl: 'https://nextjs.org/docs/app/building-your-application/routing',
      title: 'Next.js App Router Guide',
      clickCount: 1842,
      validClickCount: 1410,
      totalEarnings: 9.84,
      hoursAgo: 72,
    },
    {
      shortCode: 'Vid4Km',
      originalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      title: 'Weekly Design System Walkthrough',
      clickCount: 916,
      validClickCount: 688,
      totalEarnings: 3.42,
      hoursAgo: 38,
    },
    {
      shortCode: 'Pdf2Qp',
      originalUrl: 'https://prisma.io/docs/orm/overview/introduction/what-is-prisma',
      title: 'PostgreSQL & Prisma Architecture PDF',
      clickCount: 412,
      validClickCount: 304,
      totalEarnings: 1.74,
      hoursAgo: 12,
    },
  ];

  for (const item of starterLinks) {
    if (store.linksByCode.has(item.shortCode)) continue;
    const id = crypto.randomUUID();
    const ts = new Date(now - item.hoursAgo * 3600 * 1000).toISOString();
    const link: ShortLink = {
      id,
      shortCode: item.shortCode,
      originalUrl: item.originalUrl,
      title: item.title,
      isActive: true,
      clickCount: item.clickCount,
      validClickCount: item.validClickCount,
      totalEarnings: item.totalEarnings,
      userId,
      createdAt: ts,
      updatedAt: ts,
    };
    store.links.set(id, link);
    store.linksByCode.set(link.shortCode, id);
    void cacheShortLink({
      id: link.id,
      shortCode: link.shortCode,
      originalUrl: link.originalUrl,
      userId: link.userId,
      isActive: link.isActive,
      title: link.title,
    });
  }
}

export async function ensureUserFromSupabase(
  id: string,
  email: string,
  name: string
): Promise<UserProfile> {
  if (isDatabaseConfigured) {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (existing) return mapPrismaUser(existing);

    const created = await prisma.user.create({
      data: {
        id,
        email: email.toLowerCase(),
        name,
        referralCode: generateReferralCode(8),
      },
    });
    return mapPrismaUser(created);
  }

  const store = getStore();
  const existing = store.users.get(id);
  if (existing) return toPublicUser(existing);

  const created: StoredUser = {
    id,
    email: email.toLowerCase(),
    name,
    role: 'USER',
    balance: 15.0,
    pendingBalance: 0,
    totalEarned: 15.0,
    referralCode: generateReferralCode(8),
    defaultMethod: null,
    defaultAccount: null,
    createdAt: new Date().toISOString(),
  };
  store.users.set(id, created);
  store.usersByEmail.set(created.email, id);
  seedPreviewUserAssets(store, id);
  return toPublicUser(created);
}

export async function findLocalUserByEmail(
  email: string
): Promise<StoredUser | null> {
  const store = getStore();
  const userId = store.usersByEmail.get(email.toLowerCase());
  if (!userId) return null;
  return store.users.get(userId) ?? null;
}

export async function createLocalUser(params: {
  name: string;
  email: string;
  passwordHash: string;
  referredByCode?: string;
}): Promise<UserProfile> {
  const store = getStore();
  const normalizedEmail = params.email.toLowerCase();

  if (store.usersByEmail.has(normalizedEmail)) {
    throw new Error('EMAIL_EXISTS');
  }

  let referralCode = generateReferralCode(8);
  const existingCodes = new Set(
    Array.from(store.users.values()).map((u) => u.referralCode)
  );
  while (existingCodes.has(referralCode)) {
    referralCode = generateReferralCode(8);
  }

  const id = crypto.randomUUID();
  const user: StoredUser = {
    id,
    email: normalizedEmail,
    name: params.name,
    role: 'USER',
    balance: 15.0,
    pendingBalance: 0,
    totalEarned: 15.0,
    referralCode,
    defaultMethod: null,
    defaultAccount: null,
    createdAt: new Date().toISOString(),
    passwordHash: params.passwordHash,
  };

  store.users.set(id, user);
  store.usersByEmail.set(normalizedEmail, id);
  seedPreviewUserAssets(store, id);

  return toPublicUser(user);
}

export async function getUserById(userId: string): Promise<UserProfile | null> {
  if (isDatabaseConfigured) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    return user ? mapPrismaUser(user) : null;
  }

  const store = getStore();
  const user = store.users.get(userId);
  return user ? toPublicUser(user) : null;
}

export async function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    defaultMethod?: WithdrawalMethod | null;
    defaultAccount?: string | null;
  }
): Promise<UserProfile> {
  if (isDatabaseConfigured) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(updates.name !== undefined ? { name: updates.name } : {}),
        ...(updates.defaultMethod !== undefined
          ? { defaultMethod: updates.defaultMethod }
          : {}),
        ...(updates.defaultAccount !== undefined
          ? { defaultAccount: updates.defaultAccount }
          : {}),
      },
    });
    return mapPrismaUser(updated);
  }

  const store = getStore();
  const user = store.users.get(userId);
  if (!user) throw new Error('USER_NOT_FOUND');
  if (updates.name !== undefined) user.name = updates.name;
  if (updates.defaultMethod !== undefined) user.defaultMethod = updates.defaultMethod;
  if (updates.defaultAccount !== undefined) user.defaultAccount = updates.defaultAccount;
  return toPublicUser(user);
}

async function generateUniqueShortCode(): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = generateShortCode(6);
    if (isDatabaseConfigured) {
      const exists = await prisma.link.findUnique({
        where: { shortCode: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
    } else {
      const store = getStore();
      if (!store.linksByCode.has(candidate)) return candidate;
    }
  }
  throw new Error('SHORT_CODE_COLLISION');
}

export async function createShortLink(params: {
  userId: string;
  originalUrl: string;
  title?: string;
}): Promise<ShortLink> {
  const shortCode = await generateUniqueShortCode();

  if (isDatabaseConfigured) {
    const created = await prisma.link.create({
      data: {
        shortCode,
        originalUrl: params.originalUrl,
        title: params.title?.trim() || null,
        userId: params.userId,
      },
    });
    const link = mapPrismaLink(created);
    await cacheShortLink({
      id: link.id,
      shortCode: link.shortCode,
      originalUrl: link.originalUrl,
      userId: link.userId,
      isActive: link.isActive,
      title: link.title,
    });
    return link;
  }

  const store = getStore();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const link: ShortLink = {
    id,
    shortCode,
    originalUrl: params.originalUrl,
    title: params.title?.trim() || null,
    isActive: true,
    clickCount: 0,
    validClickCount: 0,
    totalEarnings: 0,
    userId: params.userId,
    createdAt: now,
    updatedAt: now,
  };
  store.links.set(id, link);
  store.linksByCode.set(shortCode, id);

  await cacheShortLink({
    id: link.id,
    shortCode: link.shortCode,
    originalUrl: link.originalUrl,
    userId: link.userId,
    isActive: link.isActive,
    title: link.title,
  });

  return link;
}

export async function listUserLinks(userId: string): Promise<ShortLink[]> {
  if (isDatabaseConfigured) {
    const rows = await prisma.link.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(mapPrismaLink);
  }

  const store = getStore();
  return Array.from(store.links.values())
    .filter((l) => l.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function updateUserLink(
  userId: string,
  linkId: string,
  updates: { isActive?: boolean; title?: string }
): Promise<ShortLink | null> {
  if (isDatabaseConfigured) {
    const existing = await prisma.link.findFirst({
      where: { id: linkId, userId },
    });
    if (!existing) return null;

    const updated = await prisma.link.update({
      where: { id: linkId },
      data: {
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
        ...(updates.title !== undefined ? { title: updates.title || null } : {}),
      },
    });
    const link = mapPrismaLink(updated);
    await cacheShortLink({
      id: link.id,
      shortCode: link.shortCode,
      originalUrl: link.originalUrl,
      userId: link.userId,
      isActive: link.isActive,
      title: link.title,
    });
    return link;
  }

  const store = getStore();
  const link = store.links.get(linkId);
  if (!link || link.userId !== userId) return null;

  if (updates.isActive !== undefined) link.isActive = updates.isActive;
  if (updates.title !== undefined) link.title = updates.title || null;
  link.updatedAt = new Date().toISOString();

  await cacheShortLink({
    id: link.id,
    shortCode: link.shortCode,
    originalUrl: link.originalUrl,
    userId: link.userId,
    isActive: link.isActive,
    title: link.title,
  });

  return link;
}

export async function deleteUserLink(
  userId: string,
  linkId: string
): Promise<boolean> {
  if (isDatabaseConfigured) {
    const existing = await prisma.link.findFirst({
      where: { id: linkId, userId },
      select: { id: true, shortCode: true },
    });
    if (!existing) return false;

    await prisma.link.delete({ where: { id: linkId } });
    await invalidateCachedShortLink(existing.shortCode);
    return true;
  }

  const store = getStore();
  const link = store.links.get(linkId);
  if (!link || link.userId !== userId) return false;

  store.links.delete(linkId);
  store.linksByCode.delete(link.shortCode);
  await invalidateCachedShortLink(link.shortCode);
  return true;
}

export async function resolveLinkByShortCode(shortCode: string): Promise<{
  id: string;
  shortCode: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  source: 'cache' | 'database';
} | null> {
  const cached = await getCachedShortLink(shortCode);
  if (cached) {
    return {
      id: cached.id,
      shortCode: cached.shortCode,
      originalUrl: cached.originalUrl,
      title: cached.title ?? null,
      isActive: cached.isActive,
      source: 'cache',
    };
  }

  if (isDatabaseConfigured) {
    const row = await prisma.link.findUnique({ where: { shortCode } });
    if (!row) return null;
    await cacheShortLink({
      id: row.id,
      shortCode: row.shortCode,
      originalUrl: row.originalUrl,
      userId: row.userId,
      isActive: row.isActive,
      title: row.title,
    });
    return {
      id: row.id,
      shortCode: row.shortCode,
      originalUrl: row.originalUrl,
      title: row.title,
      isActive: row.isActive,
      source: 'database',
    };
  }

  const store = getStore();
  const id = store.linksByCode.get(shortCode);
  if (!id) return null;
  const link = store.links.get(id);
  if (!link) return null;
  await cacheShortLink({
    id: link.id,
    shortCode: link.shortCode,
    originalUrl: link.originalUrl,
    userId: link.userId,
    isActive: link.isActive,
    title: link.title,
  });
  return {
    id: link.id,
    shortCode: link.shortCode,
    originalUrl: link.originalUrl,
    title: link.title,
    isActive: link.isActive,
    source: 'database',
  };
}

export async function listUserWithdrawals(
  userId: string
): Promise<WithdrawalItem[]> {
  if (isDatabaseConfigured) {
    const rows = await prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
    });
    return rows.map(mapPrismaWithdrawal);
  }

  const store = getStore();
  return Array.from(store.withdrawals.values())
    .filter((w) => w.userId === userId)
    .sort((a, b) => (a.requestedAt < b.requestedAt ? 1 : -1));
}

export async function createWithdrawalRequest(params: {
  userId: string;
  amount: number;
  method: WithdrawalMethod;
  accountInfo: string;
}): Promise<{ withdrawal: WithdrawalItem; user: UserProfile }> {
  const roundedAmount = Math.round(params.amount * 10000) / 10000;

  if (isDatabaseConfigured) {
    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.updateMany({
        where: {
          id: params.userId,
          balance: { gte: roundedAmount },
        },
        data: {
          balance: { decrement: roundedAmount },
          pendingBalance: { increment: roundedAmount },
        },
      });

      if (updatedUser.count === 0) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: params.userId,
          amount: roundedAmount,
          method: params.method,
          accountInfo: params.accountInfo,
          status: 'PENDING',
        },
      });

      const freshUser = await tx.user.findUniqueOrThrow({
        where: { id: params.userId },
      });

      return {
        withdrawal: mapPrismaWithdrawal(withdrawal),
        user: mapPrismaUser(freshUser),
      };
    });
    return result;
  }

  const store = getStore();
  const user = store.users.get(params.userId);
  if (!user) throw new Error('USER_NOT_FOUND');
  if (user.balance < roundedAmount) {
    throw new Error('INSUFFICIENT_BALANCE');
  }

  user.balance = Math.round((user.balance - roundedAmount) * 10000) / 10000;
  user.pendingBalance =
    Math.round((user.pendingBalance + roundedAmount) * 10000) / 10000;

  const id = crypto.randomUUID();
  const withdrawal: WithdrawalItem = {
    id,
    userId: user.id,
    amount: roundedAmount,
    method: params.method,
    accountInfo: params.accountInfo,
    status: 'PENDING',
    transactionRef: null,
    adminNote: null,
    requestedAt: new Date().toISOString(),
    processedAt: null,
  };
  store.withdrawals.set(id, withdrawal);

  return { withdrawal, user: toPublicUser(user) };
}

export async function listCpmRates(): Promise<CpmRateItem[]> {
  if (isDatabaseConfigured) {
    const rows = await prisma.cpmRate.findMany({
      where: { isActive: true },
      orderBy: { ratePer1000: 'desc' },
    });
    if (rows.length > 0) {
      return rows.map((r) => ({
        id: r.id,
        countryCode: r.countryCode,
        countryName: r.countryName,
        ratePer1000: Number(r.ratePer1000),
        isActive: r.isActive,
      }));
    }
  }
  return getStore().cpmRates;
}

export async function getDashboardSummary(
  userId: string
): Promise<DashboardSummary> {
  const [user, links] = await Promise.all([
    getUserById(userId),
    listUserLinks(userId),
  ]);

  if (!user) throw new Error('USER_NOT_FOUND');

  const totalLinks = links.length;
  const activeLinks = links.filter((l) => l.isActive).length;
  const totalClicks = links.reduce((sum, l) => sum + l.clickCount, 0);
  const validClicks = links.reduce((sum, l) => sum + l.validClickCount, 0);
  const linkEarnings = links.reduce((sum, l) => sum + l.totalEarnings, 0);
  const averageCpm =
    validClicks > 0 ? Math.round(((linkEarnings / validClicks) * 1000) * 100) / 100 : 0;

  return {
    totalLinks,
    activeLinks,
    totalClicks,
    validClicks,
    averageCpm,
    balance: user.balance,
    pendingBalance: user.pendingBalance,
    totalEarned: user.totalEarned,
    minimumWithdrawal: MINIMUM_WITHDRAWAL,
  };
}
