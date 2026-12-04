import type { ContentLocale } from '@/content/schema/common';
import { faqSchema, type Faq, type FaqFilter } from '@/content/schema/faq';
import { legalDocumentSchema, type LegalDocKey, type LegalDocument } from '@/content/schema/legal';
import { postSchema, type Post, type PostSummary } from '@/content/schema/post';
import {
  getSectionSchema,
  sectionSchemas,
  type ContentPage,
  type PageContent,
  type SectionData,
  type SectionKey,
} from '@/content/schema/sections';
import { seoEntrySchema, type SeoEntry, type SeoRouteKey } from '@/content/schema/seo';
import { siteSettingsSchema, type SiteSettingsData } from '@/content/schema/settings';
import {
  getDefaultFaqs,
  getDefaultPageContent,
  getDefaultSection,
  getDefaultSeo,
  getLegalTitle,
  legalIndex,
} from '@/content/defaults/content';
import { readDefaultLegalMarkdown } from '@/content/defaults/legal';
import { defaultSiteSettings } from '@/content/defaults/settings';
import { createPublicClient } from '@/lib/supabase/public';
import { logContentFallback } from './log';
import { isPreviewRequest } from './preview';
import { cacheTags } from './tags';

/*
 * Public content fetchers. Contract for every function:
 * - reads with the publishable key (RLS: published rows only), cached with tags;
 * - validates with the zod schemas in `src/content/schema`;
 * - on missing env (no request is made), DB error, missing row or invalid data it
 *   returns the defaults from `src/content/defaults` and logs on the server.
 * The public site never fails because of the database.
 */

/** Published rows of one page, keyed by section; `null` when unavailable. */
async function fetchPublishedSections(
  page: ContentPage,
  locale: ContentLocale,
): Promise<Map<string, unknown> | null> {
  // Draft Mode (admin preview): drafts override published rows, read with the staff
  // session. Off for every normal visitor, so pages stay static (see ./preview.ts).
  if (await isPreviewRequest()) {
    const { fetchDraftSections } = await import('./draft');
    const draftRows = await fetchDraftSections(page, locale);
    if (draftRows) return draftRows;
  }
  const client = createPublicClient({ tags: [cacheTags.content(page, locale)] });
  if (!client) {
    logContentFallback('getSection', 'not_configured');
    return null;
  }
  try {
    const { data, error } = await client
      .from('content_sections')
      .select('section, data')
      .eq('page', page)
      .eq('locale', locale)
      .eq('status', 'published');
    if (error) {
      logContentFallback('getSection', 'db_error', { page, locale, code: error.code });
      return null;
    }
    return new Map(data.map((row) => [row.section, row.data]));
  } catch {
    logContentFallback('getSection', 'exception', { page, locale });
    return null;
  }
}

function resolveSection<P extends ContentPage, S extends SectionKey<P>>(
  rows: Map<string, unknown> | null,
  page: P,
  section: S,
  locale: ContentLocale,
): SectionData<P, S> {
  const fallback = getDefaultSection(page, section, locale);
  if (!rows) return fallback;
  if (!rows.has(section)) {
    logContentFallback('getSection', 'missing', { page, section, locale });
    return fallback;
  }
  const parsed = getSectionSchema(page, section).safeParse(rows.get(section));
  if (!parsed.success) {
    logContentFallback('getSection', 'invalid', { page, section, locale });
    return fallback;
  }
  return parsed.data;
}

/** One section of a page, e.g. `getSection('home', 'hero', 'en')`. */
export async function getSection<P extends ContentPage, S extends SectionKey<P>>(
  page: P,
  section: S,
  locale: ContentLocale,
): Promise<SectionData<P, S>> {
  const rows = await fetchPublishedSections(page, locale);
  return resolveSection(rows, page, section, locale);
}

/** Every section of a page in one request; each section falls back independently. */
export async function getPageContent<P extends ContentPage>(
  page: P,
  locale: ContentLocale,
): Promise<PageContent<P>> {
  const rows = await fetchPublishedSections(page, locale);
  if (!rows) return getDefaultPageContent(page, locale);
  const sections = Object.keys(sectionSchemas[page]) as SectionKey<P>[];
  const result = {} as Record<string, unknown>;
  for (const section of sections) {
    result[section] = resolveSection(rows, page, section, locale);
  }
  return result as PageContent<P>;
}

/**
 * Published FAQs, sorted. `scope: 'home'` = marked "show on home"; `scope: 'page'` =
 * linked to a vertical. An empty list is respected (the team unpublished them); any
 * invalid row makes the whole list fall back to the defaults.
 */
export async function getFaqs(
  locale: ContentLocale,
  filter: FaqFilter = { scope: 'all' },
): Promise<Faq[]> {
  const fallback = () => getDefaultFaqs(locale, filter);
  const client = createPublicClient({ tags: [cacheTags.faqs(locale)] });
  if (!client) {
    logContentFallback('getFaqs', 'not_configured');
    return fallback();
  }
  try {
    let query = client
      .from('faqs')
      .select('translation_key, locale, question, answer_md, sort, show_on_home, pages')
      .eq('locale', locale)
      .eq('is_published', true);
    if (filter.scope === 'home') query = query.eq('show_on_home', true);
    if (filter.scope === 'page') query = query.contains('pages', [filter.page]);
    const { data, error } = await query.order('sort', { ascending: true });
    if (error) {
      logContentFallback('getFaqs', 'db_error', { locale, code: error.code });
      return fallback();
    }
    const faqs: Faq[] = [];
    for (const row of data) {
      const parsed = faqSchema.safeParse({
        translationKey: row.translation_key,
        locale: row.locale,
        question: row.question,
        answer: row.answer_md,
        sort: row.sort,
        showOnHome: row.show_on_home,
        pages: row.pages,
      });
      if (!parsed.success) {
        logContentFallback('getFaqs', 'invalid', { locale, key: row.translation_key });
        return fallback();
      }
      faqs.push(parsed.data);
    }
    return faqs;
  } catch {
    logContentFallback('getFaqs', 'exception', { locale });
    return fallback();
  }
}

/** SEO entry (title, description, noindex, canonical, OG image) of a route. */
export async function getSeo(route: SeoRouteKey, locale: ContentLocale): Promise<SeoEntry> {
  const fallback = getDefaultSeo(route, locale);
  const client = createPublicClient({ tags: [cacheTags.seo()] });
  if (!client) {
    logContentFallback('getSeo', 'not_configured');
    return fallback;
  }
  try {
    const { data, error } = await client
      .from('seo_pages')
      .select('title, description, noindex, canonical, og_image_path')
      .eq('route_key', route)
      .eq('locale', locale)
      .maybeSingle();
    if (error) {
      logContentFallback('getSeo', 'db_error', { route, locale, code: error.code });
      return fallback;
    }
    if (!data) {
      logContentFallback('getSeo', 'missing', { route, locale });
      return fallback;
    }
    const parsed = seoEntrySchema.safeParse({
      title: data.title,
      description: data.description,
      noindex: data.noindex,
      canonical: data.canonical,
      ogImagePath: data.og_image_path,
    });
    if (!parsed.success) {
      logContentFallback('getSeo', 'invalid', { route, locale });
      return fallback;
    }
    return parsed.data;
  } catch {
    logContentFallback('getSeo', 'exception', { route, locale });
    return fallback;
  }
}

/** Public site settings (`site_settings.data`). */
export async function getSettings(): Promise<SiteSettingsData> {
  const client = createPublicClient({ tags: [cacheTags.settings()] });
  if (!client) {
    logContentFallback('getSettings', 'not_configured');
    return defaultSiteSettings;
  }
  try {
    const { data, error } = await client
      .from('site_settings')
      .select('data')
      .eq('id', 1)
      .maybeSingle();
    if (error) {
      logContentFallback('getSettings', 'db_error', { code: error.code });
      return defaultSiteSettings;
    }
    if (!data) {
      logContentFallback('getSettings', 'missing');
      return defaultSiteSettings;
    }
    const parsed = siteSettingsSchema.safeParse(data.data);
    if (!parsed.success) {
      logContentFallback('getSettings', 'invalid');
      return defaultSiteSettings;
    }
    return parsed.data;
  } catch {
    logContentFallback('getSettings', 'exception');
    return defaultSiteSettings;
  }
}

async function defaultLegalDocument(
  doc: LegalDocKey,
  locale: ContentLocale,
): Promise<LegalDocument> {
  return {
    docKey: doc,
    locale,
    title: getLegalTitle(doc, locale),
    version: legalIndex.version,
    effectiveDate: legalIndex.effectiveDate,
    bodyMd: await readDefaultLegalMarkdown(doc, locale),
  };
}

/**
 * Current version of a legal document. The Markdown keeps `{{legalName}}`-style
 * placeholders; the page replaces them with settings before rendering (sanitized).
 */
export async function getLegalDocument(
  doc: LegalDocKey,
  locale: ContentLocale,
): Promise<LegalDocument> {
  const client = createPublicClient({ tags: [cacheTags.legal(doc, locale)] });
  if (!client) {
    logContentFallback('getLegalDocument', 'not_configured');
    return defaultLegalDocument(doc, locale);
  }
  try {
    const { data, error } = await client
      .from('legal_documents')
      .select('doc_key, locale, version, effective_date, body_md')
      .eq('doc_key', doc)
      .eq('locale', locale)
      .eq('is_current', true)
      .maybeSingle();
    if (error) {
      logContentFallback('getLegalDocument', 'db_error', { doc, locale, code: error.code });
      return defaultLegalDocument(doc, locale);
    }
    if (!data) {
      logContentFallback('getLegalDocument', 'missing', { doc, locale });
      return defaultLegalDocument(doc, locale);
    }
    const parsed = legalDocumentSchema.safeParse({
      docKey: data.doc_key,
      locale: data.locale,
      title: getLegalTitle(doc, locale),
      version: data.version,
      effectiveDate: data.effective_date,
      bodyMd: data.body_md,
    });
    if (!parsed.success) {
      logContentFallback('getLegalDocument', 'invalid', { doc, locale });
      return defaultLegalDocument(doc, locale);
    }
    return parsed.data;
  } catch {
    logContentFallback('getLegalDocument', 'exception', { doc, locale });
    return defaultLegalDocument(doc, locale);
  }
}

const postColumns =
  'translation_key, locale, slug, title, excerpt, cover_path, cover_alt, tags, author_name, published_at, seo_title, seo_description, og_image_path';

interface PostRowSummary {
  translation_key: string;
  locale: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_path: string | null;
  cover_alt: string | null;
  tags: string[];
  author_name: string;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image_path: string | null;
}

function mapPostSummary(row: PostRowSummary) {
  return {
    translationKey: row.translation_key,
    locale: row.locale,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverPath: row.cover_path,
    coverAlt: row.cover_alt,
    tags: row.tags,
    authorName: row.author_name,
    publishedAt: row.published_at,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    ogImagePath: row.og_image_path,
  };
}

const postSummarySchema = postSchema.omit({ bodyMd: true });

/**
 * Published articles of a locale, newest first. The defaults are drafts, so the
 * fallback is an empty list (Insights stays hidden; drafts are never shown).
 */
export async function getPosts(locale: ContentLocale): Promise<PostSummary[]> {
  const client = createPublicClient({ tags: [cacheTags.posts(locale)] });
  if (!client) {
    logContentFallback('getPosts', 'not_configured');
    return [];
  }
  try {
    const { data, error } = await client
      .from('posts')
      .select(postColumns)
      .eq('locale', locale)
      .eq('status', 'published')
      .order('published_at', { ascending: false });
    if (error) {
      logContentFallback('getPosts', 'db_error', { locale, code: error.code });
      return [];
    }
    const posts: PostSummary[] = [];
    for (const row of data) {
      const parsed = postSummarySchema.safeParse(mapPostSummary(row));
      if (!parsed.success) {
        logContentFallback('getPosts', 'invalid', { locale, slug: row.slug });
        continue;
      }
      posts.push(parsed.data);
    }
    return posts;
  } catch {
    logContentFallback('getPosts', 'exception', { locale });
    return [];
  }
}

/** One published article by slug, or `null` (also when the database is unavailable). */
export async function getPostBySlug(locale: ContentLocale, slug: string): Promise<Post | null> {
  const client = createPublicClient({ tags: [cacheTags.posts(locale)] });
  if (!client) {
    logContentFallback('getPostBySlug', 'not_configured');
    return null;
  }
  try {
    const { data, error } = await client
      .from('posts')
      .select(`${postColumns}, body_md`)
      .eq('locale', locale)
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();
    if (error) {
      logContentFallback('getPostBySlug', 'db_error', { locale, code: error.code });
      return null;
    }
    if (!data) return null;
    const parsed = postSchema.safeParse({ ...mapPostSummary(data), bodyMd: data.body_md });
    if (!parsed.success) {
      logContentFallback('getPostBySlug', 'invalid', { locale, slug });
      return null;
    }
    return parsed.data;
  } catch {
    logContentFallback('getPostBySlug', 'exception', { locale });
    return null;
  }
}
