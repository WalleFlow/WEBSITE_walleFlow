/**
 * Site-wide settings used as the fallback when the database is unavailable.
 * Editable values move to `site_settings` in phase 2; these remain the defaults.
 */
export const settings = {
  siteName: 'Walle',
  legalName: 'Worldwide Asset Liquidity & Ledger Exchange LLC',
  emails: {
    general: 'hello@walleflow.com',
    privacy: 'privacy@walleflow.com',
    security: 'security@walleflow.com',
  },
  /** Social network URLs; an empty string means "not published" and the link is not rendered. */
  socials: {
    linkedin: '',
    instagram: '',
    facebook: '',
    x: '',
    tiktok: '',
    youtube: '',
  },
  insightsEnabled: false,
} as const;

export type SiteSettings = typeof settings;
