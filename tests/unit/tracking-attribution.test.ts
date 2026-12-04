import { describe, expect, it } from 'vitest';
import {
  attributionLimits,
  externalReferrer,
  nextAttribution,
  parseAttributionCookie,
  serializeAttribution,
  touchFromUrl,
} from '@/lib/tracking/attribution';
import {
  attributionFromCookie,
  attributionLimits as leadLimits,
} from '@/lib/validation/lead-attribution';

const NOW = 1_765_000_000_000;

describe('attribution capture (walle_attr)', () => {
  it('stays in sync with the lead pipeline columns and limits', () => {
    expect(attributionLimits).toEqual(leadLimits);
  });

  it('first visit without parameters records the entry page only', () => {
    const value = nextAttribution(null, {
      url: 'https://walle.test/solutions',
      referrer: '',
      now: NOW,
    });
    expect(value).toEqual({
      first: { landing_page: '/solutions' },
      last: { landing_page: '/solutions' },
    });
  });

  it('captures UTM and click IDs, builds fbc and keeps only the external referrer origin+path', () => {
    const touch = touchFromUrl({
      url: 'https://walle.test/lp/boats?utm_source=meta&utm_campaign=spring&fbclid=AbC123&gclid=g1&x=1',
      referrer: 'https://l.facebook.com/l.php?u=secret',
      now: NOW,
    });
    expect(touch).toEqual({
      utm_source: 'meta',
      utm_campaign: 'spring',
      gclid: 'g1',
      fbclid: 'AbC123',
      fbc: `fb.1.${NOW}.AbC123`,
      referrer: 'https://l.facebook.com/l.php',
      landing_page: '/lp/boats',
    });
  });

  it('ignores internal referrers', () => {
    expect(
      externalReferrer('https://walle.test/about', 'https://walle.test/contact'),
    ).toBeUndefined();
    expect(
      touchFromUrl({
        url: 'https://walle.test/contact',
        referrer: 'https://walle.test/',
        now: NOW,
      }),
    ).toBeNull();
  });

  it('first touch is kept; last touch is replaced by a visit with parameters', () => {
    const first = nextAttribution(null, {
      url: 'https://walle.test/?utm_source=google&gclid=a',
      referrer: '',
      now: NOW,
    });
    expect(first).not.toBeNull();
    const second = nextAttribution(first, {
      url: 'https://walle.test/es?utm_source=tiktok&ttclid=t1',
      referrer: '',
      now: NOW + 1,
    });
    expect(second?.first).toEqual(first?.first);
    expect(second?.last).toMatchObject({ utm_source: 'tiktok', ttclid: 't1', landing_page: '/es' });
  });

  it('an internal visit without parameters changes nothing', () => {
    const first = nextAttribution(null, {
      url: 'https://walle.test/?utm_source=google',
      referrer: '',
      now: NOW,
    });
    expect(
      nextAttribution(first, {
        url: 'https://walle.test/about',
        referrer: 'https://walle.test/',
        now: NOW,
      }),
    ).toBeNull();
  });

  it('round-trips and is read by the lead pipeline as last touch completed with first (D-042)', () => {
    const value = nextAttribution(
      nextAttribution(null, {
        url: 'https://walle.test/?utm_source=google&utm_medium=cpc&gclid=a',
        referrer: '',
        now: NOW,
      }),
      { url: 'https://walle.test/?utm_source=meta', referrer: '', now: NOW },
    );
    if (!value) throw new Error('expected a value');
    const raw = serializeAttribution(value);
    expect(parseAttributionCookie(raw)).toEqual(value);
    expect(attributionFromCookie(raw)).toEqual({
      utm_source: 'meta',
      utm_medium: 'cpc',
      gclid: 'a',
    });
  });

  it('trims oversized values and stays under the cookie limit', () => {
    const long = 'x'.repeat(5000);
    const value = nextAttribution(null, {
      url: `https://walle.test/?utm_source=${long}&gclid=${long}`,
      referrer: `https://other.test/${long}`,
      now: NOW,
    });
    if (!value) throw new Error('expected a value');
    expect(value.first.utm_source).toHaveLength(200);
    expect(serializeAttribution(value).length).toBeLessThanOrEqual(3800);
  });

  it('rejects garbage cookies', () => {
    expect(parseAttributionCookie('nope')).toBeNull();
    expect(parseAttributionCookie(encodeURIComponent('[1,2]'))).toBeNull();
    expect(parseAttributionCookie(undefined)).toBeNull();
  });
});
