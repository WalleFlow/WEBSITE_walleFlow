import { describe, expect, it } from 'vitest';
import { getDefaultSection, getDefaultSeo } from '@/content/defaults/content';
import { seoRouteKeys } from '@/content/schema/seo';
import { pathnames, routing } from '@/lib/i18n/routing';
import { legalDocs, solutionSlugs } from '@/lib/routes';

const entries = Object.entries(pathnames);

describe('route table', () => {
  it('declares a pathname for every locale on every key', () => {
    for (const [key, value] of entries) {
      for (const locale of routing.locales) {
        expect(value[locale], `${key} (${locale})`).toMatch(/^\/[a-z0-9\-/]*$/);
      }
    }
  });

  it('has no duplicate external pathnames per locale', () => {
    for (const locale of routing.locales) {
      const external = entries.map(([, value]) => value[locale]);
      expect(new Set(external).size, locale).toBe(external.length);
    }
  });

  it('keeps English external pathnames identical to the internal keys', () => {
    for (const [key, value] of entries) expect(value.en).toBe(key);
  });

  it('has no trailing slashes except the root', () => {
    for (const [key, value] of entries) {
      for (const locale of routing.locales) {
        const path = value[locale];
        if (path !== '/') expect(path.endsWith('/'), `${key} (${locale})`).toBe(false);
      }
    }
  });

  it('covers every solution and legal key used by the dynamic segments', () => {
    for (const slug of solutionSlugs) expect(pathnames).toHaveProperty(`/solutions/${slug}`);
    for (const doc of legalDocs) expect(pathnames).toHaveProperty(`/legal/${doc}`);
  });

  it('matches the site map of docs/01-arquitectura.md', () => {
    expect(pathnames['/solutions/rentals'].es).toBe('/soluciones/alquileres');
    expect(pathnames['/solutions/construction-home-services'].es).toBe(
      '/soluciones/construccion-y-servicios',
    );
    expect(pathnames['/solutions/restaurants-bars'].es).toBe('/soluciones/restaurantes-y-bares');
    expect(pathnames['/legal/terms'].es).toBe('/legal/terminos');
    expect(pathnames['/thank-you'].es).toBe('/gracias');
  });
});

describe('default page content', () => {
  it('has an SEO entry and a hero title in every locale for every routed page', () => {
    const routedKeys = entries.map(([key]) => (key === '/' ? 'home' : key.split('/').pop()!));
    expect([...routedKeys].sort()).toEqual([...seoRouteKeys].sort());

    for (const locale of routing.locales) {
      for (const key of seoRouteKeys) {
        const seo = getDefaultSeo(key, locale);
        expect(seo.title.length, `${locale}.${key}.title`).toBeGreaterThan(0);
        expect(seo.description.length).toBeGreaterThan(0);
      }
      for (const key of ['home', 'how-it-works', 'solutions', 'security', 'about', 'thank-you'] as const) {
        expect(getDefaultSection(key, 'hero', locale).title.length, `${locale}.${key}.hero`).toBeGreaterThan(0);
      }
    }
  });
});
