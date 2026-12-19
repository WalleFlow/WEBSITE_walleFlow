// Idempotent seed of the Supabase database from src/content/defaults.
//
//   npm run db:seed            insert missing rows only (never overwrites the team's edits)
//   npm run db:seed -- --force overwrite seeded rows with the defaults
//
// Runs with `node --env-file=.env.local` (Node >= 22.18 strips the types). It needs
// NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY and NEVER prints their values.
// The defaults are validated against the zod schemas by `npm run test`.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/lib/supabase/database.types';

type Locale = 'en' | 'es';
type Json = Database['public']['Tables']['content_sections']['Insert']['data'];

const locales: Locale[] = ['en', 'es'];
const contentPages = [
  'global',
  'home',
  'how-it-works',
  'solutions',
  'rentals',
  'construction-home-services',
  'restaurants-bars',
  'security',
  'about',
  'contact',
  'thank-you',
  'not-found',
  'footer',
];
const force = process.argv.includes('--force');
const defaultsDir = new URL('../src/content/defaults/', import.meta.url);

function readText(relativePath: string): string {
  return readFileSync(new URL(relativePath, defaultsDir), 'utf8');
}
function readJson<T>(relativePath: string): T {
  return JSON.parse(readText(relativePath)) as T;
}
function fail(message: string): never {
  console.error(`Seed failed: ${message}`);
  process.exit(1);
}
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  fail(
    'NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set (run with --env-file=.env.local).',
  );
}

const db = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const upsertOptions = (onConflict: string) => ({ onConflict, ignoreDuplicates: !force });

async function seedContent(): Promise<number> {
  const rows: Database['public']['Tables']['content_sections']['Insert'][] = [];
  for (const locale of locales) {
    for (const page of contentPages) {
      const sections = readJson<unknown>(`${locale}/${page}.json`);
      if (!isObject(sections)) fail(`${locale}/${page}.json is not an object`);
      for (const [section, data] of Object.entries(sections)) {
        if (!isObject(data)) fail(`${locale}/${page}.json → ${section} is not an object`);
        rows.push({ page, section, locale, status: 'published', data: data as Json });
      }
    }
  }
  const { error } = await db
    .from('content_sections')
    .upsert(rows, upsertOptions('page,section,locale,status'));
  if (error) fail(`content_sections (${error.code ?? 'error'}): ${error.message}`);
  return rows.length;
}

interface FaqDefault {
  translationKey: string;
  sort: number;
  showOnHome: boolean;
  pages: string[];
  en: { question: string; answer: string };
  es: { question: string; answer: string };
}

async function seedFaqs(): Promise<number> {
  const faqs = readJson<FaqDefault[]>('faqs.json');
  const rows = faqs.flatMap((faq) =>
    locales.map((locale) => ({
      translation_key: faq.translationKey,
      locale,
      question: faq[locale].question,
      answer_md: faq[locale].answer,
      sort: faq.sort,
      is_published: true,
      show_on_home: faq.showOnHome,
      pages: faq.pages,
    })),
  );
  const { error } = await db.from('faqs').upsert(rows, upsertOptions('translation_key,locale'));
  if (error) fail(`faqs (${error.code ?? 'error'}): ${error.message}`);
  return rows.length;
}

interface SeoDefault {
  title: string;
  description: string;
  noindex: boolean;
  canonical: string | null;
  ogImagePath: string | null;
}

async function seedSeo(): Promise<number> {
  const seo = readJson<Record<Locale, Record<string, SeoDefault>>>('seo.json');
  const rows = locales.flatMap((locale) =>
    Object.entries(seo[locale]).map(([routeKey, entry]) => ({
      route_key: routeKey,
      locale,
      title: entry.title,
      description: entry.description,
      noindex: entry.noindex,
      canonical: entry.canonical,
      og_image_path: entry.ogImagePath,
    })),
  );
  const { error } = await db.from('seo_pages').upsert(rows, upsertOptions('route_key,locale'));
  if (error) fail(`seo_pages (${error.code ?? 'error'}): ${error.message}`);
  return rows.length;
}

interface LegalIndex {
  version: string;
  effectiveDate: string;
  documents: { key: string; version?: string; effectiveDate?: string }[];
}

async function seedLegal(): Promise<number> {
  const index = readJson<LegalIndex>('legal/index.json');
  // Never create a second current version: skip documents whose current version
  // was already replaced by the team (published from the admin).
  const { data: current, error: readError } = await db
    .from('legal_documents')
    .select('doc_key, locale, version')
    .eq('is_current', true);
  if (readError) fail(`legal_documents (${readError.code ?? 'error'}): ${readError.message}`);
  // A document may override the index's version and date (one added after the first five).
  const versionOf = (key: string) =>
    index.documents.find((doc) => doc.key === key)?.version ?? index.version;
  const replaced = new Set(
    current
      .filter((row) => row.version !== versionOf(row.doc_key))
      .map((row) => `${row.doc_key}:${row.locale}`),
  );

  const rows = index.documents.flatMap((doc) =>
    locales
      .filter((locale) => !replaced.has(`${doc.key}:${locale}`))
      .map((locale) => ({
        doc_key: doc.key,
        locale,
        version: doc.version ?? index.version,
        effective_date: doc.effectiveDate ?? index.effectiveDate,
        body_md: readText(`legal/${locale}/${doc.key}.md`),
        is_current: true,
      })),
  );
  if (rows.length === 0) return 0;
  const { error } = await db
    .from('legal_documents')
    .upsert(rows, upsertOptions('doc_key,locale,version'));
  if (error) fail(`legal_documents (${error.code ?? 'error'}): ${error.message}`);
  return rows.length;
}

async function seedSettings(): Promise<number> {
  const site = readJson<Json>('settings.json');
  const privateSettings = readJson<Json>('private-settings.json');
  const siteResult = await db
    .from('site_settings')
    .upsert([{ id: 1, data: site }], upsertOptions('id'));
  if (siteResult.error)
    fail(`site_settings (${siteResult.error.code ?? 'error'}): ${siteResult.error.message}`);
  const privateResult = await db
    .from('private_settings')
    .upsert([{ id: 1, data: privateSettings }], upsertOptions('id'));
  if (privateResult.error) {
    fail(
      `private_settings (${privateResult.error.code ?? 'error'}): ${privateResult.error.message}`,
    );
  }
  return 2;
}

interface PostDefault {
  translationKey: string;
  locale: Locale;
  slug: string;
  file: string;
  title: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  tags: string[];
  authorName: string;
}

async function seedPosts(): Promise<number> {
  const posts = readJson<PostDefault[]>('posts/index.json');
  // Articles are seeded as DRAFTS for the team to review; they are never published here,
  // and existing articles are never overwritten (not even with --force).
  const rows = posts.map((post) => ({
    translation_key: post.translationKey,
    locale: post.locale,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    body_md: readText(`posts/${post.file}`),
    tags: post.tags,
    author_name: post.authorName,
    status: 'draft',
    published_at: null,
    seo_title: post.seoTitle,
    seo_description: post.seoDescription,
  }));
  const { error } = await db
    .from('posts')
    .upsert(rows, { onConflict: 'locale,slug', ignoreDuplicates: true });
  if (error) fail(`posts (${error.code ?? 'error'}): ${error.message}`);
  return rows.length;
}

interface Titled {
  title: string;
  body: string;
}

/**
 * Example campaign landings (plan phase 5): rentals vertical, EN and ES, assembled ONLY from
 * approved copy already in the defaults (rentals hero and uses, Home headlines as variants,
 * Home CTA label). Seeded as UNPUBLISHED drafts with noindex; never overwritten, not even with
 * --force (the team edits them in Admin → Landings).
 */
async function seedLandings(): Promise<number> {
  const slugs: Record<Locale, string> = {
    en: 'boat-and-car-rentals',
    es: 'alquiler-de-botes-y-autos',
  };
  const rows = locales.map((locale) => {
    const rentals = readJson<{ hero: { title: string; lead: string }; uses: { items: Titled[] } }>(
      `${locale}/rentals.json`,
    );
    const home = readJson<{
      hero: { title: string; primaryCta: { label: string } };
      wait: { title: string };
    }>(`${locale}/home.json`);
    return {
      translation_key: 'example-rentals',
      locale,
      slug: slugs[locale],
      internal_name: 'Example · Rentals',
      vertical: 'rentals',
      content: {
        headline: rentals.hero.title,
        subheadline: rentals.hero.lead,
        benefits: rentals.uses.items.slice(0, 3),
        ctaLabel: home.hero.primaryCta.label,
      } as unknown as Json,
      headline_variants: [
        { key: 'wallet', headline: home.hero.title },
        { key: 'fast', headline: home.wait.title },
      ] as unknown as Json,
      form_variant: 'default',
      is_published: false,
      noindex: true,
    };
  });
  const { error } = await db
    .from('landing_pages')
    .upsert(rows, { onConflict: 'locale,slug', ignoreDuplicates: true });
  if (error) fail(`landing_pages (${error.code ?? 'error'}): ${error.message}`);
  return rows.length;
}

const results = {
  content_sections: await seedContent(),
  faqs: await seedFaqs(),
  seo_pages: await seedSeo(),
  legal_documents: await seedLegal(),
  settings: await seedSettings(),
  posts: await seedPosts(),
  landing_pages: await seedLandings(),
};

console.log(`Seed complete (${force ? 'force: rows overwritten' : 'existing rows kept'}).`);
for (const [table, count] of Object.entries(results)) {
  console.log(`  ${table}: ${count} default rows processed`);
}
