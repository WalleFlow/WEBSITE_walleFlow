import { getTranslations } from 'next-intl/server';
import type { ContentLocale } from '@/content/schema/common';
import { activeIds, type ActiveIds, type IntegrationKey, type TrackingSettings } from './config';
import { LEAD_EVENT_COOKIE } from '@/lib/security/lead-event-proof';
import { ATTR_COOKIE } from './attribution';
import { CONSENT_COOKIE, GEO_COOKIE } from './consent';

/*
 * Cookie table of the Cookie Policy (`[[cookie-table]]`), generated from the first-party cookies
 * and the integrations ACTIVE in the admin (plan phase 5). Naming a measurement vendor is allowed
 * here (legally required) and in the admin only; never in marketing copy. No payment provider
 * appears anywhere.
 */

export type CookieCategory = 'necessary' | 'analytics' | 'marketing';

export interface CookieRow {
  /** Row key (stable, for React keys and tests). */
  key: string;
  name: string;
  provider: string;
  purpose: string;
  category: string;
  duration: string;
}

export interface CookieTable {
  caption: string;
  columns: { name: string; provider: string; purpose: string; category: string; duration: string };
  rows: CookieRow[];
}

/** Vendor names (proper nouns, same in every language) and the cookies each one sets. */
const integrationCookies: Record<
  IntegrationKey,
  { provider: string; names: string; category: CookieCategory }
> = {
  gtm: { provider: 'Google Tag Manager', names: '—', category: 'analytics' },
  ga4: { provider: 'Google Analytics', names: '_ga, _ga_<ID>', category: 'analytics' },
  googleAds: { provider: 'Google Ads', names: '_gcl_au', category: 'marketing' },
  metaPixel: { provider: 'Meta', names: '_fbp, _fbc', category: 'marketing' },
  tiktok: { provider: 'TikTok', names: '_ttp, _tt_enable_cookie', category: 'marketing' },
  linkedin: {
    provider: 'LinkedIn',
    names: 'li_sugr, bcookie, lidc, UserMatchHistory, AnalyticsSyncHistory',
    category: 'marketing',
  },
  clarity: {
    provider: 'Microsoft Clarity',
    names: '_clck, _clsk, CLID, MUID',
    category: 'analytics',
  },
};

const integrationOrder: IntegrationKey[] = [
  'gtm',
  'ga4',
  'googleAds',
  'metaPixel',
  'tiktok',
  'linkedin',
  'clarity',
];

type RowKey = 'consent' | 'locale' | 'geo' | 'attribution' | 'admin' | 'leadEvent' | IntegrationKey;

export interface CookieCatalog {
  caption: string;
  columns: CookieTable['columns'];
  firstParty: string;
  categories: Record<CookieCategory, string>;
  rows: Record<RowKey, { purpose: string; duration: string }>;
}

/** Pure builder (unit-tested): rows for the first-party cookies plus each active integration. */
export function buildCookieTable(
  catalog: CookieCatalog,
  ids: ActiveIds,
  options: { usMode: boolean },
): CookieTable {
  const first = (key: RowKey, name: string, category: CookieCategory): CookieRow => ({
    key,
    name,
    provider: catalog.firstParty,
    purpose: catalog.rows[key].purpose,
    category: catalog.categories[category],
    duration: catalog.rows[key].duration,
  });

  const rows: CookieRow[] = [
    first('consent', CONSENT_COOKIE, 'necessary'),
    first('locale', 'NEXT_LOCALE', 'necessary'),
    ...(options.usMode ? [first('geo', GEO_COOKIE, 'necessary')] : []),
    first('attribution', ATTR_COOKIE, 'analytics'),
    first('admin', 'sb-…-auth-token', 'necessary'),
    // Server-side conversions (Meta / TikTok) need the browser binding of SA-010.
    ...(ids.metaPixel || ids.tiktok ? [first('leadEvent', LEAD_EVENT_COOKIE, 'marketing')] : []),
  ];

  for (const key of integrationOrder) {
    if (!ids[key]) continue;
    const vendor = integrationCookies[key];
    rows.push({
      key,
      name: vendor.names,
      provider: vendor.provider,
      purpose: catalog.rows[key].purpose,
      category: catalog.categories[vendor.category],
      duration: catalog.rows[key].duration,
    });
  }

  return { caption: catalog.caption, columns: catalog.columns, rows };
}

/**
 * Cookie table for a locale from the current settings. Server only (reads messages).
 * Usage in the Cookie Policy: `const table = await getCookieTable(locale, settings.tracking)`.
 */
export async function getCookieTable(
  locale: ContentLocale,
  tracking: TrackingSettings,
): Promise<CookieTable> {
  const t = await getTranslations({ locale, namespace: 'consent.cookieTable' });
  const rowKeys: RowKey[] = [
    'consent',
    'locale',
    'geo',
    'attribution',
    'admin',
    'leadEvent',
    ...integrationOrder,
  ];
  const catalog: CookieCatalog = {
    caption: t('caption'),
    columns: {
      name: t('name'),
      provider: t('provider'),
      purpose: t('purpose'),
      category: t('category'),
      duration: t('duration'),
    },
    firstParty: t('firstParty'),
    categories: {
      necessary: t('categories.necessary'),
      analytics: t('categories.analytics'),
      marketing: t('categories.marketing'),
    },
    rows: Object.fromEntries(
      rowKeys.map((key) => [
        key,
        { purpose: t(`rows.${key}.purpose`), duration: t(`rows.${key}.duration`) },
      ]),
    ) as CookieCatalog['rows'],
  };
  return buildCookieTable(catalog, activeIds(tracking), {
    usMode: tracking.consentMode === 'us-opt-out',
  });
}
