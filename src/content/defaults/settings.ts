import {
  privateSettingsSchema,
  siteSettingsSchema,
  type PrivateSettingsData,
  type SiteSettingsData,
} from '@/content/schema/settings';
import privateSettingsJson from './private-settings.json';
import siteSettingsJson from './settings.json';

/**
 * Full default `site_settings.data` (seed and fallback when the database is unavailable).
 * Validated at import time; `tests/unit/content-defaults.test.ts` guarantees it parses.
 */
export const defaultSiteSettings: SiteSettingsData = siteSettingsSchema.parse(siteSettingsJson);

/** Default `private_settings.data` (seed only; never sent to the browser). */
export const defaultPrivateSettings: PrivateSettingsData =
  privateSettingsSchema.parse(privateSettingsJson);

/**
 * Site-wide settings used as the fallback when the database is unavailable.
 * Kept for phase 1 consumers; new code should use `getSettings()` from `@/lib/content`.
 */
export const settings = {
  siteName: defaultSiteSettings.siteName,
  legalName: defaultSiteSettings.legalName,
  emails: defaultSiteSettings.emails,
  /** Social network URLs; an empty string means "not published" and the link is not rendered. */
  socials: defaultSiteSettings.socials,
  insightsEnabled: defaultSiteSettings.features.insights,
} as const;

export type SiteSettings = typeof settings;
