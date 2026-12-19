import { describe, expect, it } from 'vitest';
import { buildRobots } from '@/lib/seo/robots';
import { buildSitemap } from '@/lib/seo/sitemap';

const origin = 'https://walleflow.vercel.app';

describe('sitemap', () => {
  const entries = buildSitemap({}, origin);
  const urls = entries.map((entry) => entry.url);

  it('lists the 15 indexable pages in both languages', () => {
    expect(entries).toHaveLength(30);
    expect(new Set(urls).size).toBe(30);
    expect(urls).toContain(`${origin}/`);
    expect(urls).toContain(`${origin}/es`);
    expect(urls).toContain(`${origin}/es/soluciones/restaurantes-y-bares`);
    expect(urls).toContain(`${origin}/es/legal/uso-aceptable`);
    expect(urls).toContain(`${origin}/legal/refunds`);
    expect(urls).toContain(`${origin}/es/legal/reembolsos`);
  });

  it('excludes thank-you, landings, admin and api', () => {
    for (const url of urls) {
      expect(url).not.toMatch(/thank-you|gracias|\/lp\/|\/admin|\/api\//);
    }
  });

  it('gives every entry reciprocal hreflang alternates', () => {
    for (const entry of entries) {
      const languages = entry.alternates?.languages as Record<string, string>;
      expect(Object.keys(languages).sort()).toEqual(['en', 'es', 'x-default']);
      expect([languages.en, languages.es]).toContain(entry.url);
      expect(languages['x-default']).toBe(languages.en);
    }
  });

  it('uses real dates when known, the legal effective date as fallback', () => {
    const date = new Date('2026-12-01T10:00:00Z');
    const withState = buildSitemap({ 'about:en': { lastModified: date, noindex: false } }, origin);
    expect(withState.find((e) => e.url === `${origin}/about`)?.lastModified).toEqual(date);
    expect(withState.find((e) => e.url === `${origin}/legal/terms`)?.lastModified).toEqual(
      new Date('2026-12-04'),
    );
    // A document added later carries its own effective date in legal/index.json.
    expect(withState.find((e) => e.url === `${origin}/legal/refunds`)?.lastModified).toEqual(
      new Date('2026-12-18'),
    );
  });

  it('drops a page the team marked noindex (only in that language)', () => {
    const result = buildSitemap({ 'security:es': { noindex: true } }, origin).map((e) => e.url);
    expect(result).not.toContain(`${origin}/es/seguridad`);
    expect(result).toContain(`${origin}/security`);
  });
});

describe('robots', () => {
  it('production: allow all but private paths, with the sitemap', () => {
    const robots = buildRobots(false, origin);
    expect(robots.sitemap).toBe(`${origin}/sitemap.xml`);
    const rules = robots.rules as { userAgent: string; allow: string; disallow: string[] };
    expect(rules.userAgent).toBe('*');
    expect(rules.allow).toBe('/');
    expect(rules.disallow).toEqual(
      expect.arrayContaining(['/admin', '/api/', '/lp/', '/es/lp/', '/thank-you', '/es/gracias']),
    );
  });

  it('preview: disallow everything, no sitemap', () => {
    const robots = buildRobots(true, origin);
    expect(robots.rules).toEqual({ userAgent: '*', disallow: '/' });
    expect(robots.sitemap).toBeUndefined();
  });
});
