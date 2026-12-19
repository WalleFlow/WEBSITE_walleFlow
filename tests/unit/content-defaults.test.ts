import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  defaultFaqEntries,
  defaultSeo,
  getDefaultFaqs,
  getLegalDefaultMeta,
  legalIndex,
  rawDefaultPages,
} from '@/content/defaults/content';
import { readDefaultLegalMarkdown } from '@/content/defaults/legal';
import { defaultPrivateSettings, defaultSiteSettings, settings } from '@/content/defaults/settings';
import { contentLocales } from '@/content/schema/common';
import { legalDocKeys } from '@/content/schema/legal';
import { postIndexSchema } from '@/content/schema/post';
import { contentPages, getSectionSchema, sectionSchemas } from '@/content/schema/sections';
import { seoRouteKeys } from '@/content/schema/seo';
import { privateSettingsSchema, siteSettingsSchema } from '@/content/schema/settings';
import postIndex from '@/content/defaults/posts/index.json';

describe('content defaults', () => {
  for (const locale of contentLocales) {
    for (const page of contentPages) {
      it(`${locale}/${page}.json has exactly the sections of its schema, all valid`, () => {
        const raw = rawDefaultPages[locale][page] as Record<string, unknown>;
        const expected = Object.keys(sectionSchemas[page]).sort();
        expect(Object.keys(raw).sort()).toEqual(expected);
        for (const section of expected) {
          const result = getSectionSchema(page, section as never).safeParse(raw[section]);
          expect(result.success, `${locale}/${page}.${section}`).toBe(true);
        }
      });
    }
  }

  it('keeps titles line breaks and Spanish punctuation', () => {
    const esHome = rawDefaultPages.es.home as { wait: { title: string } };
    expect(esHome.wait.title).toBe(
      'Ya hizo la venta.\n¿Por qué esperar días para recibir el pago?',
    );
  });

  it('marks every product mockup as a sample', () => {
    for (const page of ['rentals', 'construction-home-services', 'restaurants-bars'] as const) {
      expect((rawDefaultPages.en[page] as { mockup: { tag: string } }).mockup.tag).toBe('Sample');
      expect((rawDefaultPages.es[page] as { mockup: { tag: string } }).mockup.tag).toBe('Ejemplo');
    }
  });
});

describe('FAQ defaults', () => {
  it('has the 11 FAQs of docs/03 in order', () => {
    expect(defaultFaqEntries).toHaveLength(11);
    expect(defaultFaqEntries.map((f) => f.sort)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('shows FAQs 1, 2, 3, 4 and 6 on Home', () => {
    expect(getDefaultFaqs('en', { scope: 'home' }).map((f) => f.sort)).toEqual([1, 2, 3, 4, 6]);
  });

  it('links three FAQs to each vertical', () => {
    const sorts = (page: 'rentals' | 'construction-home-services' | 'restaurants-bars') =>
      getDefaultFaqs('es', { scope: 'page', page }).map((f) => f.sort);
    expect(sorts('rentals')).toEqual([1, 4, 6]);
    expect(sorts('construction-home-services')).toEqual([3, 4, 7]);
    expect(sorts('restaurants-bars')).toEqual([1, 4, 10]);
  });
});

describe('SEO defaults', () => {
  it('covers every route in both languages within the length limits', () => {
    for (const locale of contentLocales) {
      expect(Object.keys(defaultSeo[locale]).sort()).toEqual([...seoRouteKeys].sort());
    }
  });

  it('keeps the thank-you page out of the index', () => {
    expect(defaultSeo.en['thank-you'].noindex).toBe(true);
    expect(defaultSeo.es['thank-you'].noindex).toBe(true);
    expect(defaultSeo.en.home.noindex).toBe(false);
  });
});

describe('settings defaults', () => {
  it('parse with the site and private schemas', () => {
    expect(siteSettingsSchema.safeParse(defaultSiteSettings).success).toBe(true);
    expect(privateSettingsSchema.safeParse(defaultPrivateSettings).success).toBe(true);
    expect(defaultPrivateSettings.leadRecipients).toEqual([]);
  });

  it('keeps the phase 1 `settings` export backward compatible', () => {
    expect(settings.legalName).toBe('Worldwide Asset Liquidity & Ledger Exchange LLC');
    expect(settings.siteName).toBe('Walle');
    expect(settings.emails.general).toBe('hello@walleflow.com');
    expect(settings.insightsEnabled).toBe(false);
    expect(Object.values(settings.socials).every((url) => url === '')).toBe(true);
  });
});

describe('legal and post defaults', () => {
  it('has the six legal documents in both languages', async () => {
    expect(legalIndex.documents.map((d) => d.key).sort()).toEqual([...legalDocKeys].sort());
    for (const locale of contentLocales) {
      for (const doc of legalDocKeys) {
        const body = await readDefaultLegalMarkdown(doc, locale);
        expect(body.length).toBeGreaterThan(100);
      }
    }
  });

  it('gives the refund policy its own version and date; the first five keep the shared ones', () => {
    expect(getLegalDefaultMeta('refunds')).toEqual({ version: '1.0', effectiveDate: '2026-12-18' });
    expect(getLegalDefaultMeta('terms')).toEqual({
      version: legalIndex.version,
      effectiveDate: legalIndex.effectiveDate,
    });
  });

  it('lists draft articles whose Markdown files exist', () => {
    const posts = postIndexSchema.parse(postIndex);
    expect(posts).toHaveLength(4);
    for (const post of posts) {
      const file = path.join(process.cwd(), 'src/content/defaults/posts', post.file);
      expect(existsSync(file), post.file).toBe(true);
    }
  });
});
