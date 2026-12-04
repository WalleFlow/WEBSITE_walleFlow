import { siteSettingsSchema } from '@/content/schema/settings';
import { defaultSiteSettings } from '@/content/defaults/settings';
import type { TrackingSettings } from '@/lib/tracking/config';
import { readPublicSupabaseEnv } from '@/lib/validation/env';

/*
 * Tracking settings for the proxy (CSP and US opt-out geo cookie). In-memory cache per server
 * instance, 60 s, stale-while-revalidate: only a cold instance waits for the database, and never
 * longer than the timeout. On any failure the last good value (or the defaults: everything off)
 * is used, so the proxy never fails because of Supabase.
 */

const TTL_MS = 60_000;
const TIMEOUT_MS = 1_500;

interface CacheEntry {
  value: TrackingSettings;
  at: number;
}

let cache: CacheEntry | null = null;
let inflight: Promise<TrackingSettings> | null = null;

async function fetchTracking(): Promise<TrackingSettings> {
  const env = readPublicSupabaseEnv();
  if (!env) return defaultSiteSettings.tracking;
  const url = `${env.url.replace(/\/+$/, '')}/rest/v1/site_settings?id=eq.1&select=data`;
  const response = await fetch(url, {
    headers: { apikey: env.publishableKey, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`site_settings:${response.status}`);
  const rows = (await response.json()) as { data?: unknown }[];
  const parsed = siteSettingsSchema.safeParse(rows[0]?.data);
  if (!parsed.success) throw new Error('site_settings:invalid');
  return parsed.data.tracking;
}

function refresh(now: number): Promise<TrackingSettings> {
  inflight ??= fetchTracking()
    .catch((error: unknown) => {
      console.warn('[proxy] tracking settings unavailable', {
        reason: error instanceof Error ? error.message : 'unknown',
      });
      return cache?.value ?? defaultSiteSettings.tracking;
    })
    .then((value) => {
      cache = { value, at: now };
      return value;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export async function getProxyTrackingSettings(now = Date.now()): Promise<TrackingSettings> {
  if (cache) {
    if (now - cache.at > TTL_MS) void refresh(now);
    return cache.value;
  }
  return refresh(now);
}

/** Tests only. */
export function resetProxyTrackingCache(): void {
  cache = null;
  inflight = null;
}
