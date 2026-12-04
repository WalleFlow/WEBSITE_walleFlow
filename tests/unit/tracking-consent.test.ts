import { describe, expect, it } from 'vitest';
import {
  acceptAll,
  allows,
  applyGpc,
  consentVersionFrom,
  DENIED,
  normalizeCountry,
  parseConsent,
  resolveConsent,
  serializeConsent,
} from '@/lib/tracking/consent';
import { consentFromCookie } from '@/lib/validation/lead-attribution';

const V = '1.0/1.0';

describe('walle_consent cookie', () => {
  it('round-trips through serialize/parse', () => {
    const raw = serializeConsent({ analytics: true, marketing: false }, V, 1_700_000_000_000);
    expect(parseConsent(raw)).toEqual({
      v: V,
      analytics: true,
      marketing: false,
      ts: 1_700_000_000_000,
    });
  });

  it('is readable by the lead pipeline (consent_state)', () => {
    const raw = serializeConsent({ analytics: true, marketing: true }, V);
    expect(consentFromCookie(raw)).toMatchObject({ v: V, analytics: true, marketing: true });
  });

  it.each([
    undefined,
    '',
    'not-json',
    encodeURIComponent('[]'),
    encodeURIComponent(JSON.stringify({ v: V, analytics: 'yes', marketing: false, ts: 1 })),
    encodeURIComponent(JSON.stringify({ v: '', analytics: true, marketing: false, ts: 1 })),
    encodeURIComponent(JSON.stringify({ analytics: true, marketing: false, ts: 1 })),
    '%E0%A4%A',
    'x'.repeat(600),
  ])('rejects malformed value %#', (raw) => {
    expect(parseConsent(raw)).toBeNull();
  });
});

describe('resolveConsent', () => {
  const stored = { v: V, analytics: true, marketing: true, ts: 1 };

  it('opt-in by default: nothing allowed, undecided, banner shown', () => {
    const result = resolveConsent({
      stored: null,
      version: V,
      mode: 'opt-in',
      country: 'US',
      gpc: false,
    });
    expect(result).toEqual({
      choice: DENIED,
      decided: false,
      showBanner: true,
      source: 'opt-in-default',
    });
  });

  it('uses a stored choice with the current version', () => {
    const result = resolveConsent({
      stored,
      version: V,
      mode: 'opt-in',
      country: null,
      gpc: false,
    });
    expect(result).toMatchObject({
      choice: { analytics: true, marketing: true },
      decided: true,
      showBanner: false,
    });
  });

  it('asks again when the policy version changes', () => {
    const result = resolveConsent({
      stored,
      version: '1.1/1.0',
      mode: 'opt-in',
      country: null,
      gpc: false,
    });
    expect(result).toMatchObject({ choice: DENIED, decided: false, showBanner: true });
  });

  it('GPC forces marketing off even with a stored "accept all"', () => {
    const result = resolveConsent({ stored, version: V, mode: 'opt-in', country: null, gpc: true });
    expect(result.choice).toEqual({ analytics: true, marketing: false });
  });

  it('US opt-out mode: US visitors load by default and still see the banner', () => {
    const result = resolveConsent({
      stored: null,
      version: V,
      mode: 'us-opt-out',
      country: 'US',
      gpc: false,
    });
    expect(result).toMatchObject({
      choice: { analytics: true, marketing: true },
      decided: true,
      showBanner: true,
    });
  });

  it('US opt-out mode respects GPC for marketing', () => {
    const result = resolveConsent({
      stored: null,
      version: V,
      mode: 'us-opt-out',
      country: 'US',
      gpc: true,
    });
    expect(result.choice).toEqual({ analytics: true, marketing: false });
  });

  it('US opt-out mode keeps opt-in for everyone else and for unknown countries', () => {
    for (const country of ['ES', 'CO', null]) {
      const result = resolveConsent({
        stored: null,
        version: V,
        mode: 'us-opt-out',
        country,
        gpc: false,
      });
      expect(result.decided).toBe(false);
      expect(result.choice).toEqual(DENIED);
    }
  });

  it('US opt-out mode respects a stored rejection', () => {
    const rejected = { v: V, analytics: false, marketing: false, ts: 1 };
    const result = resolveConsent({
      stored: rejected,
      version: V,
      mode: 'us-opt-out',
      country: 'US',
      gpc: false,
    });
    expect(result).toMatchObject({ choice: DENIED, decided: true, showBanner: false });
  });
});

describe('helpers', () => {
  it('acceptAll respects GPC', () => {
    expect(acceptAll(false)).toEqual({ analytics: true, marketing: true });
    expect(acceptAll(true)).toEqual({ analytics: true, marketing: false });
    expect(applyGpc({ analytics: false, marketing: true }, true)).toEqual({
      analytics: false,
      marketing: false,
    });
  });

  it('allows() per category and "any"', () => {
    expect(allows({ analytics: true, marketing: false }, 'analytics')).toBe(true);
    expect(allows({ analytics: true, marketing: false }, 'marketing')).toBe(false);
    expect(allows({ analytics: false, marketing: true }, 'any')).toBe(true);
    expect(allows(DENIED, 'any')).toBe(false);
  });

  it('normalizes countries and builds the version', () => {
    expect(normalizeCountry(' us ')).toBe('US');
    expect(normalizeCountry('USA')).toBeNull();
    expect(normalizeCountry(null)).toBeNull();
    expect(consentVersionFrom('1.0', '1.1')).toBe('1.0/1.1');
  });
});
