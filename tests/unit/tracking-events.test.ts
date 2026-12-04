import { describe, expect, it } from 'vitest';
import { defaultSiteSettings } from '@/content/defaults/settings';
import {
  activeIds,
  directIntegrations,
  normalizeId,
  toTrackingConfig,
  type TrackingSettings,
} from '@/lib/tracking/config';
import { mapEvent, safeToken, type MapOptions } from '@/lib/tracking/events';
import { applyTrackingOverride } from '@/lib/tracking/test-override';

const allDirect: MapOptions = {
  gtm: false,
  direct: { ga4: true, googleAds: true, meta: true, tiktok: true, linkedin: true, clarity: true },
};

function names(calls: ReturnType<typeof mapEvent>) {
  return calls.map((call) => `${call.destination}:${call.name}`).sort();
}

describe('event map (docs/05)', () => {
  it('page_view', () => {
    expect(
      names(mapEvent('page_view', { page_path: '/', page_location: 'https://x/' }, allDirect)),
    ).toEqual(['ga4:page_view', 'meta:PageView', 'tiktok:Pageview']);
  });

  it('view_solution → view_item with item_category, ViewContent', () => {
    const calls = mapEvent('view_solution', { vertical: 'rentals' }, allDirect);
    expect(names(calls)).toEqual([
      'clarity:view_solution',
      'ga4:view_item',
      'meta:ViewContent',
      'tiktok:ViewContent',
    ]);
    expect(calls.find((call) => call.destination === 'ga4')?.params).toMatchObject({
      item_category: 'rentals',
    });
  });

  it('cta_click → select_content and ClickButton', () => {
    const calls = mapEvent('cta_click', { cta_id: 'request-access', location: 'hero' }, allDirect);
    expect(names(calls)).toEqual(['clarity:cta_click', 'ga4:select_content', 'tiktok:ClickButton']);
    expect(calls.find((call) => call.destination === 'ga4')?.params).toMatchObject({
      content_type: 'cta',
      content_id: 'request-access',
    });
  });

  it('form_start → GA4 only (plus Clarity)', () => {
    expect(names(mapEvent('form_start', { form_variant: 'short' }, allDirect))).toEqual([
      'clarity:form_start',
      'ga4:form_start',
    ]);
  });

  it('generate_lead → GA4, Ads conversion, Lead, SubmitForm', () => {
    const calls = mapEvent(
      'generate_lead',
      { business_type: 'rentals', monthly_volume: 'lt_10k', locale: 'en' },
      allDirect,
    );
    expect(names(calls)).toEqual([
      'clarity:generate_lead',
      'ga4:generate_lead',
      'googleAds:conversion',
      'meta:Lead',
      'tiktok:SubmitForm',
    ]);
  });

  it('contact_click and schedule_click', () => {
    expect(names(mapEvent('contact_click', { channel: 'whatsapp' }, allDirect))).toEqual([
      'clarity:contact_click',
      'ga4:contact',
      'meta:Contact',
      'tiktok:Contact',
    ]);
    expect(names(mapEvent('schedule_click', {}, allDirect))).toEqual([
      'clarity:schedule_click',
      'ga4:schedule',
      'meta:Schedule',
    ]);
  });

  it('with GTM everything goes to dataLayer only', () => {
    const calls = mapEvent(
      'generate_lead',
      { business_type: 'rentals', monthly_volume: 'unsure', locale: 'es' },
      {
        ...allDirect,
        gtm: true,
      },
    );
    expect(calls).toEqual([
      {
        destination: 'dataLayer',
        name: 'generate_lead',
        params: { business_type: 'rentals', monthly_volume: 'unsure', locale: 'es' },
      },
    ]);
  });

  it('nothing active → nothing mapped', () => {
    expect(
      mapEvent('page_view', { page_path: '/', page_location: '/' }, { gtm: false, direct: {} }),
    ).toEqual([]);
  });

  it('safeToken accepts only simple tokens', () => {
    expect(safeToken(' Request-Access ')).toBe('request-access');
    expect(safeToken('<script>')).toBeNull();
    expect(safeToken('')).toBeNull();
  });
});

function tracking(overrides: Partial<TrackingSettings>): TrackingSettings {
  return { ...defaultSiteSettings.tracking, ...overrides };
}

describe('tracking config', () => {
  it('normalizes and validates IDs', () => {
    expect(normalizeId('googleAds', '123456789')).toBe('AW-123456789');
    expect(normalizeId('ga4', 'g-abc1234')).toBe('G-ABC1234');
    expect(normalizeId('gtm', 'gtm-xyz12')).toBe('GTM-XYZ12');
    expect(normalizeId('metaPixel', 'abc')).toBeNull();
    expect(normalizeId('clarity', 'ABCDEF12')).toBe('abcdef12');
  });

  it('an integration is active only when enabled AND with a valid ID', () => {
    const ids = activeIds(
      tracking({
        ga4: { id: 'G-ABCDE12', enabled: true },
        metaPixel: { id: '123456789012', enabled: false },
        tiktok: { id: '', enabled: true },
      }),
    );
    expect(ids).toEqual({ ga4: 'G-ABCDE12' });
  });

  it('GTM replaces the direct pixels', () => {
    expect(
      directIntegrations({ gtm: 'GTM-ABCD1', ga4: 'G-ABCDE12', metaPixel: '1234567890' }),
    ).toEqual({ gtm: 'GTM-ABCD1' });
    expect(directIntegrations({ ga4: 'G-ABCDE12' })).toEqual({ ga4: 'G-ABCDE12' });
  });

  it('builds the client config (Ads label only with an Ads ID; privacy link with US mode)', () => {
    const config = toTrackingConfig(
      tracking({
        googleAds: { id: '', conversionLabel: 'abcDEF', enabled: true },
        consentMode: 'us-opt-out',
        testMode: true,
      }),
      'v1',
    );
    expect(config).toMatchObject({
      adsConversionLabel: '',
      debug: true,
      privacyChoicesLink: true,
      consentVersion: 'v1',
    });
  });

  it('test override merges valid JSON and ignores anything else', () => {
    const base = defaultSiteSettings.tracking;
    const raw = encodeURIComponent(
      JSON.stringify({ testMode: true, ga4: { id: 'G-TEST1234', enabled: true } }),
    );
    expect(applyTrackingOverride(base, raw)).toMatchObject({
      testMode: true,
      ga4: { id: 'G-TEST1234', enabled: true },
    });
    expect(applyTrackingOverride(base, 'garbage')).toBe(base);
    const bad = encodeURIComponent(JSON.stringify({ ga4: { id: '<script>', enabled: true } }));
    expect(applyTrackingOverride(base, bad)).toBe(base);
  });
});
