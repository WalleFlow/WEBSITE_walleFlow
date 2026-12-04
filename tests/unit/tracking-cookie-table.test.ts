import { describe, expect, it } from 'vitest';
import en from '@/messages/en/consent.json';
import es from '@/messages/es/consent.json';
import { buildCookieTable, type CookieCatalog } from '@/lib/tracking/cookie-table';
import { mapLandingRow, pickHeadline } from '@/lib/content/landings';

function catalog(messages: typeof en): CookieCatalog {
  const t = messages.cookieTable;
  return {
    caption: t.caption,
    columns: {
      name: t.name,
      provider: t.provider,
      purpose: t.purpose,
      category: t.category,
      duration: t.duration,
    },
    firstParty: t.firstParty,
    categories: t.categories,
    rows: t.rows,
  };
}

const PAYMENT_WORDS = /moonpay|stripe|visa|mastercard|circle|coinbase|bank/i;

describe('cookie table', () => {
  it('lists only first-party cookies when no integration is active', () => {
    const table = buildCookieTable(catalog(en), {}, { usMode: false });
    expect(table.rows.map((row) => row.name)).toEqual([
      'walle_consent',
      'NEXT_LOCALE',
      'walle_attr',
      'sb-…-auth-token',
    ]);
    expect(table.rows.every((row) => row.provider === 'Walle (first party)')).toBe(true);
  });

  it('adds walle_geo in US mode and one row per ACTIVE integration (ES)', () => {
    const table = buildCookieTable(
      catalog(es),
      { ga4: 'G-ABCDE12', metaPixel: '123456789012' },
      { usMode: true },
    );
    expect(table.rows.map((row) => row.key)).toEqual([
      'consent',
      'locale',
      'geo',
      'attribution',
      'admin',
      'leadEvent',
      'ga4',
      'metaPixel',
    ]);
    expect(table.rows.find((row) => row.key === 'leadEvent')).toMatchObject({
      name: 'walle_lead',
      category: 'Marketing',
      duration: '2 horas',
    });
    expect(table.rows.find((row) => row.key === 'ga4')).toMatchObject({
      provider: 'Google Analytics',
      category: 'Analítica',
      duration: 'Hasta 2 años',
    });
    expect(table.rows.find((row) => row.key === 'metaPixel')?.category).toBe('Marketing');
  });

  it('never names a payment provider', () => {
    const all = {
      gtm: 'GTM-A1B2',
      ga4: 'G-AB12CD',
      googleAds: 'AW-1234567',
      metaPixel: '12345678',
      tiktok: 'CABCDEFGH1',
      linkedin: '1234',
      clarity: 'abcdef12',
    };
    for (const messages of [en, es]) {
      const table = buildCookieTable(catalog(messages), all, { usMode: true });
      expect(JSON.stringify(table)).not.toMatch(PAYMENT_WORDS);
    }
  });
});

describe('landing helpers', () => {
  const row = {
    translation_key: 'k',
    locale: 'en',
    slug: 'boats',
    vertical: 'rentals',
    content: {
      headline: 'Default headline',
      subheadline: 'Sub',
      benefits: [
        { title: 'A', body: 'a' },
        { title: 'B', body: 'b' },
        { title: 'C', body: 'c' },
      ],
      ctaLabel: 'Request access',
    },
    headline_variants: [{ key: 'fast', headline: 'Fast headline' }],
    form_variant: 'default',
    noindex: true,
    is_published: true,
  };

  it('maps a valid row and rejects an invalid one', () => {
    expect(mapLandingRow(row, 'en')).toMatchObject({
      slug: 'boats',
      vertical: 'rentals',
      formVariant: 'default',
    });
    expect(mapLandingRow({ ...row, content: { headline: 'x' } }, 'en')).toBeNull();
    expect(mapLandingRow({ ...row, vertical: 'casino' }, 'en')).toBeNull();
  });

  it('picks only admin-defined headline variants from ?v=', () => {
    const landing = mapLandingRow(row, 'en');
    if (!landing) throw new Error('expected landing');
    expect(pickHeadline(landing, 'fast')).toEqual({ headline: 'Fast headline', variant: 'fast' });
    expect(pickHeadline(landing, 'Buy now!')).toEqual({
      headline: 'Default headline',
      variant: null,
    });
    expect(pickHeadline(landing, undefined)).toEqual({
      headline: 'Default headline',
      variant: null,
    });
    expect(pickHeadline(landing, ['fast'])).toEqual({
      headline: 'Default headline',
      variant: null,
    });
  });
});
