import { expect, test, type Page } from '@playwright/test';
import { routing, type AppLocale, type AppPathname } from '../../src/lib/i18n/routing';
import { externalPath, routeKeys } from './helpers';

/*
 * Phase 7 (technical SEO). Every public page in EN and ES: one H1, unique title and description,
 * self canonical, reciprocal hreflang (en, es, x-default → EN), parseable JSON-LD with the
 * expected types and Google's required properties; special files and noindex pages.
 */

type JsonLd = Record<string, unknown> & { '@type': string };

const NOINDEX: AppPathname[] = ['/thank-you'];
const indexable = routeKeys.filter((key) => !NOINDEX.includes(key));
const solutions: AppPathname[] = [
  '/solutions/rentals',
  '/solutions/construction-home-services',
  '/solutions/restaurants-bars',
];

function expectedTypes(key: AppPathname): string[] {
  if (key === '/') return ['FAQPage', 'Organization', 'WebSite'];
  if (key === '/how-it-works') return ['BreadcrumbList', 'FAQPage'];
  if (solutions.includes(key)) return ['BreadcrumbList', 'FAQPage', 'Service'];
  return ['BreadcrumbList'];
}

interface Head {
  title: string;
  description: string | null;
  canonical: string | null;
  alternates: Record<string, string>;
  robots: string | null;
  ogImage: string | null;
  ogUrl: string | null;
  jsonLd: JsonLd[];
}

async function readHead(page: Page): Promise<Head> {
  return page.evaluate(() => {
    const attr = (selector: string, name: string) =>
      document.querySelector(selector)?.getAttribute(name) ?? null;
    const alternates: Record<string, string> = {};
    for (const link of document.querySelectorAll('link[rel="alternate"][hreflang]')) {
      alternates[link.getAttribute('hreflang') ?? ''] = link.getAttribute('href') ?? '';
    }
    const jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')].map(
      (script) => JSON.parse(script.textContent ?? 'null'),
    );
    return {
      title: document.title,
      description: attr('meta[name="description"]', 'content'),
      canonical: attr('link[rel="canonical"]', 'href'),
      alternates,
      robots: attr('meta[name="robots"]', 'content'),
      ogImage: attr('meta[property="og:image"]', 'content'),
      ogUrl: attr('meta[property="og:url"]', 'content'),
      jsonLd,
    };
  });
}

function validateJsonLd(node: JsonLd) {
  expect(node['@context']).toBe('https://schema.org');
  switch (node['@type']) {
    case 'Organization': {
      expect(node.name).toBe('Walle');
      expect(node.legalName).toBe('Worldwide Asset Liquidity & Ledger Exchange LLC');
      expect(String(node.url)).toMatch(/^https?:\/\//);
      expect(String((node.logo as { url: string }).url)).toMatch(/^https?:\/\/.+\/icon\.png$/);
      for (const banned of [
        'aggregateRating',
        'review',
        'telephone',
        'foundingDate',
        'numberOfEmployees',
      ]) {
        expect(node).not.toHaveProperty(banned);
      }
      break;
    }
    case 'WebSite':
      expect(node.name).toBe('Walle');
      expect(String(node.url)).toMatch(/^https?:\/\//);
      expect(node.inLanguage).toMatch(/^(en|es)-US$/);
      break;
    case 'BreadcrumbList': {
      const items = node.itemListElement as { position: number; name: string; item: string }[];
      expect(items.length).toBeGreaterThanOrEqual(2);
      items.forEach((item, index) => {
        expect(item.position).toBe(index + 1);
        expect(item.name.length).toBeGreaterThan(0);
        expect(item.item).toMatch(/^https?:\/\//);
      });
      break;
    }
    case 'FAQPage': {
      const questions = node.mainEntity as {
        '@type': string;
        name: string;
        acceptedAnswer: { '@type': string; text: string };
      }[];
      expect(questions.length).toBeGreaterThan(0);
      for (const question of questions) {
        expect(question['@type']).toBe('Question');
        expect(question.name.length).toBeGreaterThan(0);
        expect(question.acceptedAnswer['@type']).toBe('Answer');
        expect(question.acceptedAnswer.text.length).toBeGreaterThan(0);
      }
      break;
    }
    case 'Service':
      expect(String(node.name).length).toBeGreaterThan(0);
      expect((node.provider as { name: string }).name).toBe('Walle');
      expect(node).not.toHaveProperty('offers');
      break;
    default:
      throw new Error(`Unexpected JSON-LD type ${node['@type']}`);
  }
}

const providerNames = /moonpay|stripe|coinbase|circle|visa|mastercard/i;

for (const locale of routing.locales) {
  for (const key of indexable) {
    const path = externalPath(locale, key);

    test(`SEO ${locale} ${path}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('h1')).toHaveCount(1);

      const head = await readHead(page);
      expect(head.title.length).toBeGreaterThan(0);
      expect(head.description?.length ?? 0).toBeGreaterThan(0);
      expect(head.robots ?? '').not.toContain('noindex');

      // Canonical: absolute, this very page.
      expect(head.canonical).toMatch(/^https?:\/\//);
      const canonical = new URL(head.canonical ?? '');
      expect(canonical.pathname).toBe(path);
      expect(head.ogUrl).toBe(head.canonical);

      // hreflang: en, es and x-default (→ EN), and this page is one of them.
      expect(Object.keys(head.alternates).sort()).toEqual(['en', 'es', 'x-default']);
      expect(head.alternates[locale]).toBe(head.canonical);
      expect(head.alternates['x-default']).toBe(head.alternates.en);
      for (const other of routing.locales) {
        expect(new URL(head.alternates[other] ?? '').pathname).toBe(
          externalPath(other as AppLocale, key),
        );
      }

      // JSON-LD: parseable, expected types, required properties, no provider names.
      const types = head.jsonLd.map((node) => node['@type']).sort();
      expect(types).toEqual(expectedTypes(key));
      head.jsonLd.forEach(validateJsonLd);
      expect(JSON.stringify(head.jsonLd)).not.toMatch(providerNames);

      // FAQPage = exactly the questions rendered on the page.
      const faq = head.jsonLd.find((node) => node['@type'] === 'FAQPage');
      if (faq) {
        const rendered = (await page.locator('details summary').allTextContents()).map((t) =>
          t.trim(),
        );
        const names = (faq.mainEntity as { name: string }[]).map((q) => q.name);
        expect(names).toEqual(rendered);
      }

      // OG image: generated PNG, served locally.
      expect(head.ogImage).toMatch(/\/og\/(en|es)\/[a-z-]+\.png$/);
      const image = await page.request.get(new URL(head.ogImage ?? '').pathname);
      expect(image.status()).toBe(200);
      expect(image.headers()['content-type']).toBe('image/png');
    });
  }
}

test('titles and descriptions are unique; hreflang is reciprocal', async ({ page }) => {
  // Visits every indexable page in both locales: more than the default budget on a busy machine.
  test.setTimeout(90_000);
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  const alternatesByCanonical = new Map<string, Record<string, string>>();

  for (const locale of routing.locales) {
    for (const key of indexable) {
      const path = externalPath(locale, key);
      await page.goto(path);
      const head = await readHead(page);
      expect(
        titles.has(head.title),
        `duplicate title "${head.title}" on ${path} and ${titles.get(head.title)}`,
      ).toBe(false);
      titles.set(head.title, path);
      const description = head.description ?? '';
      expect(descriptions.has(description), `duplicate description on ${path}`).toBe(false);
      descriptions.set(description, path);
      alternatesByCanonical.set(head.canonical ?? '', head.alternates);
    }
  }

  // Every alternate URL is itself a canonical page that points back with the same set.
  for (const [canonical, alternates] of alternatesByCanonical) {
    for (const lang of ['en', 'es']) {
      const target = alternates[lang] ?? '';
      expect(alternatesByCanonical.has(target), `${canonical} → ${target}`).toBe(true);
      expect(alternatesByCanonical.get(target)).toEqual(alternates);
    }
  }
});

test('noindex: thank-you (EN/ES), unknown landing, 404', async ({ page }) => {
  for (const path of [externalPath('en', '/thank-you'), externalPath('es', '/thank-you')]) {
    await page.goto(path);
    expect((await readHead(page)).robots).toContain('noindex');
  }
  for (const path of ['/lp/this-landing-does-not-exist', '/this/does/not-exist']) {
    await page.goto(path);
    expect((await readHead(page)).robots).toContain('noindex');
  }
});

test('special files', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toContain('xml');
  const xml = await sitemap.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] ?? '').pathname);
  expect(locs).toHaveLength(indexable.length * routing.locales.length);
  for (const locale of routing.locales) {
    for (const key of indexable) expect(locs).toContain(externalPath(locale, key));
  }
  expect(xml).not.toMatch(/thank-you|gracias|\/lp\/|\/admin|\/api\//);
  expect(xml).toContain('hreflang="x-default"');

  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toContain('text/plain');
  const robotsText = await robots.text();
  expect(robotsText).toContain('Disallow: /admin');
  expect(robotsText).toContain('Disallow: /api/');
  expect(robotsText).toContain('Disallow: /lp/');
  expect(robotsText).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
  expect(robotsText).not.toMatch(/Disallow: \/\s*$/m);

  const llms = await request.get('/llms.txt');
  expect(llms.status()).toBe(200);
  expect(llms.headers()['content-type']).toContain('text/plain');
  const llmsText = await llms.text();
  expect(llmsText.startsWith('# Walle\n')).toBe(true);
  expect(llmsText).toContain('typically within minutes');
  expect(llmsText).toContain('Worldwide Asset Liquidity & Ledger Exchange LLC');
  expect(llmsText).not.toMatch(providerNames);

  const security = await request.get('/.well-known/security.txt');
  expect(security.status()).toBe(200);
  expect(security.headers()['content-type']).toContain('text/plain');
  const securityText = await security.text();
  expect(securityText).toMatch(/^Contact: mailto:\S+@\S+$/m);
  expect(securityText).toMatch(/^Expires: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/m);
  expect(securityText).toContain('Preferred-Languages: en, es');
  expect(securityText).toMatch(/^Canonical: https?:\/\/.+\/\.well-known\/security\.txt$/m);

  const admin = await request.get('/admin/login', { maxRedirects: 0 });
  expect(admin.headers()['x-robots-tag']).toContain('noindex');
});
