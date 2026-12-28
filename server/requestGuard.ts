/**
 * Protects the paid Gemini endpoints: per-client rate limits, cross-site blocking and
 * strict clean-up of untrusted JSON. Counters live in memory, so on serverless hosts the
 * limit applies per warm instance. For a hard global cap add the host's own rate limiting.
 */

export const AI_ROUTES = new Set([
  '/api/oracle',
  '/api/oracle-stream',
  '/api/mirror',
  '/api/mirror-stream',
  '/api/tarot-life',
  '/api/tarot-life-stream',
  '/api/daily',
]);

type RouteGroup = 'ai' | 'tts' | 'lookup' | 'link';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const LIMITS: Record<RouteGroup, { windowMs: number; max: number }[]> = {
  ai: [
    { windowMs: MINUTE, max: 10 },
    { windowMs: HOUR, max: 80 },
  ],
  tts: [
    { windowMs: MINUTE, max: 15 },
    { windowMs: HOUR, max: 120 },
  ],
  lookup: [{ windowMs: MINUTE, max: 120 }],
  link: [
    { windowMs: MINUTE, max: 30 },
    { windowMs: HOUR, max: 300 },
  ],
};

const MAX_TRACKED_CLIENTS = 5000;
const hits = new Map<string, number[]>();

export function resetRateLimits(): void {
  hits.clear();
}

/** Returns 0 when the request is allowed, otherwise the seconds to wait. */
export function takeRateLimitSlot(client: string, group: RouteGroup, now = Date.now()): number {
  const rules = LIMITS[group];
  const longest = Math.max(...rules.map((r) => r.windowMs));
  const key = `${group}:${client}`;
  const recent = (hits.get(key) || []).filter((t) => now - t < longest);

  for (const { windowMs, max } of rules) {
    const inWindow = recent.filter((t) => now - t < windowMs);
    if (inWindow.length >= max) {
      hits.set(key, recent);
      return Math.max(1, Math.ceil((inWindow[inWindow.length - max] + windowMs - now) / 1000));
    }
  }

  recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_TRACKED_CLIENTS) {
    hits.delete(hits.keys().next().value!);
  }
  return 0;
}

export function routeGroupFor(pathname: string): RouteGroup {
  if (pathname === '/api/tts') return 'tts';
  if (AI_ROUTES.has(pathname)) return 'ai';
  if (/^\/api\/(invite|push)/.test(pathname)) return 'link';
  return 'lookup';
}

/** The last X-Forwarded-For entry is the one added by the trusted proxy in front of us. */
export function resolveClientId(
  getHeader: (name: string) => string | undefined | null,
  trustedAddress?: string,
  socketAddress?: string
): string {
  if (trustedAddress) return trustedAddress;
  const forwarded = getHeader('x-forwarded-for')?.split(',').pop()?.trim();
  return forwarded || socketAddress || 'unknown';
}

/** Browsers set Sec-Fetch-Site themselves, so another website cannot spend our Gemini quota. */
export function isCrossSite(getHeader: (name: string) => string | undefined | null): boolean {
  return getHeader('sec-fetch-site') === 'cross-site';
}

export function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
