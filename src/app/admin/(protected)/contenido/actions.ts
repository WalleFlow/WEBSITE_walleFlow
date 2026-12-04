'use server';

import { contentLocales } from '@/content/schema/common';
import { assertDb, runStaffAction } from '@/lib/admin/action';
import { sectionPayloadSchema, sectionRefSchema } from '@/lib/admin/content';
import { expireTags } from '@/lib/admin/revalidate';
import { cacheTags } from '@/lib/content/tags';

/** Saves the EN and ES drafts of one section (validated with the section schema). */
export async function saveSectionDraft(input: unknown) {
  return runStaffAction({ role: 'editor' }, sectionPayloadSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase.from('content_sections').upsert(
      contentLocales.map((locale) => ({
        page: data.page,
        section: data.section,
        locale,
        status: 'draft',
        data: data[locale] as never,
        updated_by: userId,
      })),
      { onConflict: 'page,section,locale,status' },
    );
    assertDb(error, 'saveSectionDraft');
  });
}

/** Saves the drafts and publishes them (draft → published in one DB function per locale). */
export async function publishSection(input: unknown) {
  return runStaffAction({ role: 'editor' }, sectionPayloadSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase.from('content_sections').upsert(
      contentLocales.map((locale) => ({
        page: data.page,
        section: data.section,
        locale,
        status: 'draft',
        data: data[locale] as never,
        updated_by: userId,
      })),
      { onConflict: 'page,section,locale,status' },
    );
    assertDb(error, 'publishSection.draft');
    for (const locale of contentLocales) {
      const { error: publishError } = await supabase.rpc('publish_content_section', {
        p_page: data.page,
        p_section: data.section,
        p_locale: locale,
      });
      assertDb(publishError, 'publishSection.publish');
    }
    expireTags(contentLocales.map((locale) => cacheTags.content(data.page, locale)));
  });
}

/** Deletes the drafts of a section (the published version stays). */
export async function discardSectionDraft(input: unknown) {
  return runStaffAction({ role: 'editor' }, sectionRefSchema, input, async ({ supabase }, data) => {
    const { error } = await supabase
      .from('content_sections')
      .delete()
      .eq('page', data.page)
      .eq('section', data.section)
      .eq('status', 'draft');
    assertDb(error, 'discardSectionDraft');
  });
}
