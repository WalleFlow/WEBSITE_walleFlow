import { z } from 'zod';
import { readPublicSupabaseEnv } from '@/lib/validation/env';

/*
 * Redirects managed from the admin (`redirects` table, docs/05), applied by src/proxy.ts to public
 * requests. Exact path match only. In-memory cache per server instance (60 s, stale-while-
 * revalidate, like csp-settings.ts). Never throws: on missing env or any failure the last good
 * list (or none) is used, so a Supabase outage never breaks the site.
 */

const TTL_MS = 60_000;
const TIMEOUT_MS = 1_500;
const MAX_HOPS = 5;

export interface RedirectRule {
  source: string;
  destination: string;
  permanent: boolean;
}

export interface RedirectMatch {
  destination: string;
  status: 301 | 302;
}

const rowSchema = z.object({
  source: z.string().startsWith('/').max(2000),
  destination: z.string().min(1).max(2000),
  permanent: z.boolean(),
});

/** Paths that a redirect must never shadow (admin, APIs, Next internals, special files). */
const RESERVED = /^\/(?:admin|api|_next|_vercel|\.well-known)(?:\/|$)/;

/** Normalizes a path for matching: no trailing slash (except root), no query or hash. */
export function normalizePath(path: string): string {
  const bare = path.split(/[?#]/, 1)[0] ?? '';
  if (bare.length > 1 && bare.endsWith('/')) return bare.replace(/\/+$/, '') || '/';
  return bare;
}

/**
 * Accepts only a same-site relative path (`/x`, not `//host` or `/\host`) or an absolute https
 * URL. Returns the destination to send in `Location`, or null when it is unsafe or malformed.
 */
export function validateDestination(destination: string): string | null {
  const value = destination.trim();
  // Control characters / whitespace could smuggle a different target past the checks.
  if (!value || /[\u0000-\u001f\u007f\s\\]/.test(value)) return null;
  if (value.startsWith('/')) {
    if (value.startsWith('//')) return null;
    try {
      // Resolving against a dummy origin must not change the origin (rejects tricks like `/\`).
      const url = new URL(value, 'https://walle.invalid');
      if (url.origin !== 'https://walle.invalid') return null;
      return `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return null;
    }
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Valid rules only: safe destination, non-reserved source, source ≠ destination. */
export function sanitizeRules(rows: readonly unknown[]): RedirectRule[] {
  const rules: RedirectRule[] = [];
  for (const row of rows) {
    const parsed = rowSchema.safeParse(row);
    if (!parsed.success) continue;
    const source = normalizePath(parsed.data.source);
    if (RESERVED.test(source)) continue;
    const destination = validateDestination(parsed.data.destination);
    if (!destination) continue;
    rules.push({ source, destination, permanent: parsed.data.permanent });
  }
  return rules;
}

/** Same-site path of a destination (relative, or absolute on `origin`), else null. */
function sameSitePath(destination: string, origin: string | null): string | null {
  if (destination.startsWith('/')) return normalizePath(destination);
  if (!origin) return null;
  try {
    const url = new URL(destination);
    return url.origin === origin ? normalizePath(url.pathname) : null;
  } catch {
    return null;
  }
}

/**
 * Redirect for a request path. Chains are followed (max 5 hops) so the visitor gets one redirect
 * to the final target; a chain that loops back, or a rule pointing to itself, yields nothing.
 * The status is 301 only if every hop is permanent.
 */
export function resolveRedirect(
  pathname: string,
  rules: readonly RedirectRule[],
  origin: string | null = null,
): RedirectMatch | null {
  const bySource = new Map(rules.map((rule) => [rule.source, rule]));
  const start = normalizePath(pathname);
  const rule = bySource.get(start);
  if (!rule) return null;

  const seen = new Set([start]);
  let permanent = rule.permanent;
  let destination = rule.destination;
  for (let hops = 0; ; hops += 1) {
    const nextPath = sameSitePath(destination, origin);
    if (nextPath === null) break;
    if (seen.has(nextPath)) return null;
    seen.add(nextPath);
    const next = bySource.get(nextPath);
    if (!next) break;
    if (hops + 1 >= MAX_HOPS) return null;
    permanent &&= next.permanent;
    destination = next.destination;
  }
  return { destination, status: permanent ? 301 : 302 };
}

interface CacheEntry {
  rules: RedirectRule[];
  at: number;
}

let cache: CacheEntry | null = null;
let inflight: Promise<RedirectRule[]> | null = null;

async function fetchRules(): Promise<RedirectRule[]> {
  const env = readPublicSupabaseEnv();
  if (!env) return [];
  const url = `${env.url.replace(/\/+$/, '')}/rest/v1/redirects?is_active=eq.true&select=source,destination,permanent&limit=1000`;
  const response = await fetch(url, {
    headers: { apikey: env.publishableKey, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`redirects:${response.status}`);
  const rows: unknown = await response.json();
  return sanitizeRules(Array.isArray(rows) ? rows : []);
}

function refresh(now: number): Promise<RedirectRule[]> {
  inflight ??= fetchRules()
    .catch((error: unknown) => {
      console.warn('[proxy] redirects unavailable', {
        reason: error instanceof Error ? error.message : 'unknown',
      });
      return cache?.rules ?? [];
    })
    .then((rules) => {
      cache = { rules, at: now };
      return rules;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Active, validated redirect rules (cached). Never throws. */
export async function getRedirectRules(now = Date.now()): Promise<RedirectRule[]> {
  try {
    if (cache) {
      if (now - cache.at > TTL_MS) void refresh(now);
      return cache.rules;
    }
    return await refresh(now);
  } catch {
    return [];
  }
}

/** Redirect for a public request path, or null. Never throws. */
export async function findRedirect(
  pathname: string,
  origin: string | null,
): Promise<RedirectMatch | null> {
  try {
    const rules = await getRedirectRules();
    if (rules.length === 0) return null;
    return resolveRedirect(pathname, rules, origin);
  } catch {
    return null;
  }
}

/** Tests only. */
export function resetRedirectCache(): void {
  cache = null;
  inflight = null;
}
