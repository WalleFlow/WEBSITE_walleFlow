import type { ContentLocale } from '@/content/schema/common';
import {
  headlineVariantsSchema,
  landingContentSchema,
  landingFormVariantSchema,
  landingSlugSchema,
  landingVerticalSchema,
  type HeadlineVariant,
  type LandingContent,
} from '@/content/schema/landing';
import { createPublicClient } from '@/lib/supabase/public';
import { logContentFallback } from './log';
import { isPreviewRequest } from './preview';
import { cacheTags } from './tags';

/** A campaign landing as `/lp/[slug]` renders it (one locale). */
export interface LandingPage {
  translationKey: string;
  locale: ContentLocale;
  slug: string;
  vertical: 'rentals' | 'construction-home-services' | 'restaurants-bars' | null;
  content: LandingContent;
  variants: HeadlineVariant[];
  formVariant: 'default' | 'full';
  noindex: boolean;
  isPublished: boolean;
}

interface LandingRow {
  translation_key: string;
  locale: string;
  slug: string;
  vertical: string | null;
  content: unknown;
  headline_variants: unknown;
  form_variant: string;
  noindex: boolean;
  is_published: boolean;
}

const columns =
  'translation_key, locale, slug, vertical, content, headline_variants, form_variant, noindex, is_published';

/** Validates a row; `null` when anything is off (an invalid landing is never rendered). */
export function mapLandingRow(row: LandingRow, locale: ContentLocale): LandingPage | null {
  const content = landingContentSchema.safeParse(row.content);
  const variants = headlineVariantsSchema.safeParse(row.headline_variants);
  const formVariant = landingFormVariantSchema.safeParse(row.form_variant);
  const vertical = row.vertical ? landingVerticalSchema.safeParse(row.vertical) : null;
  if (
    !content.success ||
    !variants.success ||
    !formVariant.success ||
    (vertical && !vertical.success)
  ) {
    return null;
  }
  return {
    translationKey: row.translation_key,
    locale,
    slug: row.slug,
    vertical: vertical?.success ? vertical.data : null,
    content: content.data,
    variants: variants.data,
    formVariant: formVariant.data,
    noindex: row.noindex,
    isPublished: row.is_published,
  };
}

/** Draft Mode (admin preview): read with the staff session, unpublished rows included (RLS). */
async function fetchPreviewLanding(
  locale: ContentLocale,
  slug: string,
): Promise<LandingRow | null | undefined> {
  try {
    const { createSupabaseServerClient } = await import('@/lib/supabase/server');
    const supabase = await createSupabaseServerClient();
    if (!supabase) return undefined;
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || claims?.claims.aal !== 'aal2') return undefined;
    const { data, error } = await supabase
      .from('landing_pages')
      .select(columns)
      .eq('locale', locale)
      .eq('slug', slug)
      .maybeSingle();
    if (error) return undefined;
    return data;
  } catch {
    return undefined;
  }
}

/**
 * Published landing by locale and slug, or `null` (unknown, unpublished, invalid or the database
 * is unavailable: landings have no defaults, the page answers 404). In Draft Mode an active staff
 * session (aal2) also sees unpublished landings. Cached with the `landings:{locale}` tag.
 */
export async function getLandingPage(
  locale: ContentLocale,
  slug: string,
): Promise<LandingPage | null> {
  if (!landingSlugSchema.safeParse(slug).success) return null;

  if (await isPreviewRequest()) {
    const preview = await fetchPreviewLanding(locale, slug);
    if (preview) return mapLandingRow(preview, locale);
  }

  const client = createPublicClient({ tags: [cacheTags.landings(locale)] });
  if (!client) {
    logContentFallback('getLandingPage', 'not_configured');
    return null;
  }
  try {
    const { data, error } = await client
      .from('landing_pages')
      .select(columns)
      .eq('locale', locale)
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();
    if (error) {
      logContentFallback('getLandingPage', 'db_error', { locale, code: error.code });
      return null;
    }
    if (!data) return null;
    const landing = mapLandingRow(data, locale);
    if (!landing) logContentFallback('getLandingPage', 'invalid', { locale, slug });
    return landing;
  } catch {
    logContentFallback('getLandingPage', 'exception', { locale });
    return null;
  }
}

/** The headline for `?v=`: only a variant defined in the admin, never text from the URL. */
export function pickHeadline(
  landing: Pick<LandingPage, 'content' | 'variants'>,
  variant: unknown,
): {
  headline: string;
  variant: string | null;
} {
  if (typeof variant === 'string') {
    const match = landing.variants.find((item) => item.key === variant);
    if (match) return { headline: match.headline, variant: match.key };
  }
  return { headline: landing.content.headline, variant: null };
}
