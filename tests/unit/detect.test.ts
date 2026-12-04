import { describe, expect, it } from 'vitest';
import {
  decideRootRedirect,
  isBot,
  preferredLanguage,
  type RootRedirectInput,
} from '@/lib/i18n/detect';

const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

function decide(overrides: Partial<RootRedirectInput> = {}) {
  return decideRootRedirect({
    pathname: '/',
    cookieLocale: undefined,
    userAgent: CHROME,
    acceptLanguage: 'es-CO,es;q=0.9,en;q=0.8',
    ...overrides,
  });
}

describe('preferredLanguage', () => {
  it('returns null without a header or without supported languages', () => {
    expect(preferredLanguage(null)).toBeNull();
    expect(preferredLanguage('')).toBeNull();
    expect(preferredLanguage('fr-FR,de;q=0.8,*;q=0.1')).toBeNull();
  });

  it('honors q-values', () => {
    expect(preferredLanguage('en;q=0.5,es;q=0.9')).toBe('es');
    expect(preferredLanguage('es;q=0.4,en;q=0.9')).toBe('en');
  });

  it('breaks ties by header order', () => {
    expect(preferredLanguage('es,en')).toBe('es');
    expect(preferredLanguage('en,es')).toBe('en');
  });

  it('matches regional variants and ignores q=0', () => {
    expect(preferredLanguage('es-MX')).toBe('es');
    expect(preferredLanguage('en-US,es;q=0')).toBe('en');
  });

  it('ignores unsupported languages ranked above supported ones', () => {
    expect(preferredLanguage('pt-BR,es;q=0.8,en;q=0.6')).toBe('es');
  });
});

describe('isBot', () => {
  it('detects crawlers and treats a missing user agent as non-browser', () => {
    expect(isBot(GOOGLEBOT)).toBe(true);
    expect(isBot('Mozilla/5.0 (compatible; bingbot/2.0)')).toBe(true);
    expect(isBot('facebookexternalhit/1.1')).toBe(true);
    expect(isBot(undefined)).toBe(true);
    expect(isBot('')).toBe(true);
  });

  it('does not flag regular browsers or curl', () => {
    expect(isBot(CHROME)).toBe(false);
    expect(isBot('curl/8.9.1')).toBe(false);
  });
});

describe('decideRootRedirect', () => {
  it('redirects Spanish-preferring first visits on / to /es', () => {
    expect(decide()).toBe('/es');
  });

  it('does not redirect English-preferring or unsupported-language visitors', () => {
    expect(decide({ acceptLanguage: 'en-US,en;q=0.9' })).toBeNull();
    expect(decide({ acceptLanguage: 'fr-FR' })).toBeNull();
    expect(decide({ acceptLanguage: null })).toBeNull();
  });

  it('never redirects any path other than /', () => {
    expect(decide({ pathname: '/about' })).toBeNull();
    expect(decide({ pathname: '/es' })).toBeNull();
    expect(decide({ pathname: '/es/nosotros' })).toBeNull();
    expect(decide({ pathname: '/solutions/rentals', cookieLocale: 'es' })).toBeNull();
  });

  it('never redirects bots', () => {
    expect(decide({ userAgent: GOOGLEBOT })).toBeNull();
    expect(decide({ userAgent: null })).toBeNull();
  });

  it('lets the cookie win over Accept-Language', () => {
    expect(decide({ cookieLocale: 'es', acceptLanguage: 'en-US' })).toBe('/es');
    expect(decide({ cookieLocale: 'en', acceptLanguage: 'es-CO' })).toBeNull();
  });

  it('ignores an unknown cookie value', () => {
    expect(decide({ cookieLocale: 'fr' })).toBeNull();
  });
});
