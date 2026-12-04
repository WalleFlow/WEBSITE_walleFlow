import { describe, expect, it } from 'vitest';
import {
  attributionFromCookie,
  consentFromCookie,
  metaCookie,
  pickAttribution,
} from '@/lib/validation/lead-attribution';

describe('attribution', () => {
  it('keeps known keys only, trimmed, cleaned and cut to the column limits', () => {
    expect(
      pickAttribution({
        utm_source: '  google\u0000 ',
        utm_campaign: 'c'.repeat(300),
        evil: 'x',
        gclid: 42,
        utm_term: '   ',
      }),
    ).toEqual({ utm_source: 'google', utm_campaign: 'c'.repeat(200) });
  });

  it('reads the walle_attr cookie: last touch completed by the first touch', () => {
    const raw = encodeURIComponent(
      JSON.stringify({
        first: { utm_source: 'google', utm_medium: 'cpc', referrer: 'https://google.com/' },
        last: { utm_source: 'meta', fbclid: 'abc' },
      }),
    );
    expect(attributionFromCookie(raw)).toEqual({
      utm_source: 'meta',
      utm_medium: 'cpc',
      referrer: 'https://google.com/',
      fbclid: 'abc',
    });
    expect(attributionFromCookie(JSON.stringify({ utm_source: 'flat' }))).toEqual({ utm_source: 'flat' });
  });

  it('returns null for absent, malformed or empty cookies', () => {
    expect(attributionFromCookie(undefined)).toBeNull();
    expect(attributionFromCookie('{not json')).toBeNull();
    expect(attributionFromCookie('[]')).toBeNull();
    expect(attributionFromCookie('{}')).toBeNull();
    expect(attributionFromCookie('x'.repeat(9000))).toBeNull();
  });

  it('accepts a small consent object and rejects anything else', () => {
    expect(consentFromCookie(JSON.stringify({ analytics: true, marketing: false, v: 1 }))).toEqual({
      analytics: true,
      marketing: false,
      v: 1,
    });
    expect(consentFromCookie('nope')).toBeNull();
    expect(consentFromCookie(JSON.stringify({ a: [1, 2] }))).toBeNull();
  });

  it('accepts only well-formed Meta cookies', () => {
    expect(metaCookie('fb.1.1733300000000.AbCdEf123')).toBe('fb.1.1733300000000.AbCdEf123');
    expect(metaCookie('fb.1.1733300000000.<script>')).toBeUndefined();
    expect(metaCookie(undefined)).toBeUndefined();
  });
});
