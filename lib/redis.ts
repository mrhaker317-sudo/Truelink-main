import Redis from 'ioredis';

export interface CachedLinkPayload {
  id: string;
  shortCode: string;
  originalUrl: string;
  userId: string;
  isActive: boolean;
  title?: string | null;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const LINK_CACHE_PREFIX = 'link:';

type MemoryEntry = {
  value: string;
  expiresAt: number;
};

const globalForRedis = globalThis as unknown as {
  redisClient: Redis | null | undefined;
  memoryCache: Map<string, MemoryEntry> | undefined;
};

const memoryCache = globalForRedis.memoryCache ?? new Map<string, MemoryEntry>();
globalForRedis.memoryCache = memoryCache;

export const isRedisConfigured = Boolean(
  process.env.REDIS_URL && process.env.REDIS_URL.trim().length > 0
);

function getRedisClient(): Redis | null {
  if (!isRedisConfigured) return null;
  if (globalForRedis.redisClient) return globalForRedis.redisClient;

  const client = new Redis(process.env.REDIS_URL as string, {
    maxRetriesPerRequest: 2,
    lazyConnect: true,
    enableOfflineQueue: false,
  });

  client.on('error', (err) => {
    console.error('[redis] connection error:', err.message);
  });

  globalForRedis.redisClient = client;
  return client;
}

function getMemoryValue(key: string): string | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function setMemoryValue(key: string, value: string, ttlSeconds: number) {
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheShortLink(
  payload: CachedLinkPayload,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<void> {
  const key = `${LINK_CACHE_PREFIX}${payload.shortCode}`;
  const serialized = JSON.stringify(payload);
  setMemoryValue(key, serialized, ttlSeconds);

  const client = getRedisClient();
  if (!client) return;

  try {
    await client.set(key, serialized, 'EX', ttlSeconds);
  } catch (err) {
    console.error('[redis] failed to cache link:', (err as Error).message);
  }
}

export async function getCachedShortLink(
  shortCode: string
): Promise<CachedLinkPayload | null> {
  const key = `${LINK_CACHE_PREFIX}${shortCode}`;
  const client = getRedisClient();

  if (client) {
    try {
      const raw = await client.get(key);
      if (raw) return JSON.parse(raw) as CachedLinkPayload;
    } catch (err) {
      console.error('[redis] failed to read cached link:', (err as Error).message);
    }
  }

  const localRaw = getMemoryValue(key);
  if (!localRaw) return null;
  try {
    return JSON.parse(localRaw) as CachedLinkPayload;
  } catch {
    return null;
  }
}

export async function invalidateCachedShortLink(shortCode: string): Promise<void> {
  const key = `${LINK_CACHE_PREFIX}${shortCode}`;
  memoryCache.delete(key);

  const client = getRedisClient();
  if (!client) return;

  try {
    await client.del(key);
  } catch (err) {
    console.error('[redis] failed to invalidate link:', (err as Error).message);
  }
}
