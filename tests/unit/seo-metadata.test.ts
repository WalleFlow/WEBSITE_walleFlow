import { describe, expect, it } from 'vitest';
import { getDefaultSeo } from '@/content/defaults/content';
import { defaultSiteSettings } from '@/content/defaults/settings';
import { buildPageMetadata, mediaPublicUrl, verificationMetadata } from '@/lib/seo/build-metadata';
import { languageAlternates, pageUrl, seoRoutePaths } from '@/lib/seo/routes';
import { absoluteUrl, isPreviewDeployment, siteOrigin } from '@/lib/seo/site';

const origin = 'https://walleflow.vercel.app';

function build(
  key: Parameters<typeof buildPageMetadata>[0]['key'],
  locale: 'en' | 'es',
  extra = {},
) {
  return buildPageMetadata({
    key,
    locale,
    seo: getDefaultSeo(key, locale),
    siteName: 'Walle',
    ogAlt: 'alt',
    origin,
    preview: false,
    ...extra,
  });
}

describe('site helpers', () => {
  it('normalizes NEXT_PUBLIC_SITE_URL to an origin', () => {
    expect(siteOrigin({ NEXT_PUBLIC_SITE_URL: 'https://walleflow.vercel.app/' })).toBe(origin);
    expect(siteOrigin({ NEXT_PUBLIC_SITE_URL: 'https://walleflow.com/some/path' })).toBe(
      'https://walleflow.com',
    );
    expect(siteOrigin({})).toBe('http://localhost:3000');
    expect(siteOrigin({ NEXT_PUBLIC_SITE_URL: 'javascript:alert(1)' })).toBe(
      'http://localhost:3000',
    );
    expect(absoluteUrl('/', origin)).toBe(`${origin}/`);
    expect(absoluteUrl('/es', origin)).toBe(`${origin}/es`);
  });

  it('treats only VERCEL_ENV=preview as a preview', () => {
    expect(isPreviewDeployment({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(isPreviewDeployment({ VERCEL_ENV: 'production' })).toBe(false);
    expect(isPreviewDeployment({})).toBe(false);
  });
});

describe('page URLs and hreflang', () => {
  it('covers every SEO route key', () => {
    expect(Object.keys(seoRoutePaths)).toHaveLength(15);
  });

  it('builds reciprocal alternates with x-default to English', () => {
    expect(languageAlternates('how-it-works', origin)).toEqual({
      en: `${origin}/how-it-works`,
      es: `${origin}/es/como-funciona`,
      'x-default': `${origin}/how-it-works`,
    });
    expect(languageAlternates('home', origin)).toEqual({
      en: `${origin}/`,
      es: `${origin}/es`,
      'x-default': `${origin}/`,
    });
  });

  it('localizes vertical and legal paths', () => {
    expect(pageUrl('rentals', 'es', origin)).toBe(`${origin}/es/soluciones/alquileres`);
    expect(pageUrl('terms', 'es', origin)).toBe(`${origin}/es/legal/terminos`);
    expect(pageUrl('terms', 'en', origin)).toBe(`${origin}/legal/terms`);
  });
});

describe('buildPageMetadata', () => {
  it('Home EN: absolute title, self canonical, hreflang, OG and Twitter', () => {
    const meta = build('home', 'en', { options: { absoluteTitle: true } });
    expect(meta.title).toEqual({ absolute: getDefaultSeo('home', 'en').title });
    expect(meta.alternates?.canonical).toBe(`${origin}/`);
    expect(meta.alternates?.languages).toEqual(languageAlternates('home', origin));
    expect(meta.robots).toEqual({ index: true, follow: true });
    const og = meta.openGraph as Record<string, unknown>;
    expect(og.type).toBe('website');
    expect(og.siteName).toBe('Walle');
    expect(og.locale).toBe('en_US');
    expect(og.alternateLocale).toEqual(['es_US']);
    expect(og.url).toBe(`${origin}/`);
    expect(og.images).toEqual([
      { url: `${origin}/og/en/home.png`, width: 1200, height: 630, alt: 'alt', type: 'image/png' },
    ]);
    expect((meta.twitter as Record<string, unknown>).card).toBe('summary_large_image');
  });

  it('ES localized pathname: canonical is the Spanish URL, title gets the suffix in OG', () => {
    const meta = build('how-it-works', 'es');
    expect(meta.alternates?.canonical).toBe(`${origin}/es/como-funciona`);
    const og = meta.openGraph as Record<string, unknown>;
    expect(og.locale).toBe('es_US');
    expect(og.title).toBe(`${getDefaultSeo('how-it-works', 'es').title} | Walle`);
    expect(og.images).toMatchObject([{ url: `${origin}/og/es/how-it-works.png` }]);
  });

  it('legal document in Spanish', () => {
    const meta = build('privacy', 'es');
    expect(meta.alternates?.canonical).toBe(`${origin}/es/legal/privacidad`);
    expect(meta.alternates?.languages).toMatchObject({ en: `${origin}/legal/privacy` });
    expect(meta.description).toContain('Worldwide Asset Liquidity & Ledger Exchange LLC');
  });

  it('thank-you is always noindex; option and stored flag force noindex too', () => {
    expect(build('thank-you', 'en').robots).toEqual({ index: false, follow: false });
    expect(build('about', 'en', { options: { noindex: true } }).robots).toEqual({
      index: false,
      follow: false,
    });
    const seo = { ...getDefaultSeo('about', 'en'), noindex: true };
    expect(build('about', 'en', { seo }).robots).toEqual({ index: false, follow: false });
  });

  it('previews are noindex, nofollow everywhere', () => {
    expect(build('home', 'en', { preview: true }).robots).toEqual({ index: false, follow: false });
  });

  it('honours a canonical override and an uploaded OG image', () => {
    const seo = {
      ...getDefaultSeo('about', 'en'),
      canonical: 'https://walleflow.com/about',
      ogImagePath: 'og/about.png',
    };
    const meta = build('about', 'en', { seo, supabaseUrl: 'https://abc.supabase.co' });
    expect(meta.alternates?.canonical).toBe('https://walleflow.com/about');
    expect((meta.openGraph as Record<string, unknown>).images).toEqual([
      {
        url: 'https://abc.supabase.co/storage/v1/object/public/media/og/about.png',
        alt: 'About Walle | Walle',
      },
    ]);
  });
});

describe('media URL and verification', () => {
  it('rejects traversal and non-https bases', () => {
    expect(mediaPublicUrl('../x.png', 'https://abc.supabase.co')).toBeNull();
    expect(mediaPublicUrl('a.png', 'http://abc.supabase.co')).toBeNull();
    expect(mediaPublicUrl('a.png', undefined)).toBeNull();
  });

  it('emits only the verification codes that are set', () => {
    expect(verificationMetadata(defaultSiteSettings)).toBeUndefined();
    const settings = {
      ...defaultSiteSettings,
      verification: { google: 'g-code', bing: 'b-code', meta: '' },
    };
    expect(verificationMetadata(settings)).toEqual({
      google: 'g-code',
      other: { 'msvalidate.01': 'b-code' },
    });
  });
});
