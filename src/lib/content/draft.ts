import 'server-only';
import type { ContentLocale } from '@/content/schema/common';
import type { ContentPage } from '@/content/schema/sections';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Draft Mode reader: published rows of a page overlaid with its draft rows, read with
 * the visitor's own session. Only an MFA-verified (`aal2`) session can get here, and RLS
 * returns draft rows only to active staff (`is_staff()`), so a leaked Draft Mode cookie
 * alone never exposes drafts. Returns `null` (→ normal published path) otherwise.
 */
export async function fetchDraftSections(
  page: ContentPage,
  locale: ContentLocale,
): Promise<Map<string, unknown> | null> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || claims?.claims.aal !== 'aal2') return null;

    const { data, error } = await supabase
      .from('content_sections')
      .select('section, status, data')
      .eq('page', page)
      .eq('locale', locale);
    if (error) return null;

    const rows = new Map<string, unknown>();
    for (const row of data) if (row.status === 'published') rows.set(row.section, row.data);
    for (const row of data) if (row.status === 'draft') rows.set(row.section, row.data);
    return rows;
  } catch {
    return null;
  }
}
