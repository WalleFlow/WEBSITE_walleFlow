import { siteSettingsSchema } from '@/content/schema/settings';
import type { TrackingSettings } from './config';

/*
 * E2E-only override of `site_settings.tracking` for ONE browser, through the cookie
 * `walle_test_tracking` (URI-encoded JSON, any subset of the tracking settings). Lets Playwright
 * configure fake IDs without writing the real `site_settings` row. Callers must check
 * `testOverridesAllowed()` first (build flag + never on Vercel production).
 */

const trackingOverrideSchema = siteSettingsSchema.shape.tracking.partial();

/** Merges the override into the settings; returns them unchanged on any problem. */
export function applyTrackingOverride(
  tracking: TrackingSettings,
  rawCookie: string | undefined,
): TrackingSettings {
  if (!rawCookie || rawCookie.length > 4096) return tracking;
  try {
    const parsed = trackingOverrideSchema.safeParse(JSON.parse(decodeURIComponent(rawCookie)));
    return parsed.success ? { ...tracking, ...parsed.data } : tracking;
  } catch {
    return tracking;
  }
}
