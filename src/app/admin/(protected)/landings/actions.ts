'use server';

import { randomBytes } from 'node:crypto';
import { contentLocales } from '@/content/schema/common';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { faqKeySchema, slugKey } from '@/lib/admin/faqs';
import { landingFormSchema } from '@/lib/admin/landings';
import { expireTags } from '@/lib/admin/revalidate';
import { cacheTags } from '@/lib/content/tags';

const landingTags = () => contentLocales.map((locale) => cacheTags.landings(locale));

export async function saveLanding(input: unknown) {
  return runStaffAction({ role: 'editor' }, landingFormSchema, input, async ({ supabase, userId }, data) => {
    const key = data.translationKey ?? slugKey(data.shared.internalName, randomBytes(3).toString('hex'));
    for (const locale of contentLocales) {
      const row = {
        translation_key: key,
        locale,
        slug: data[locale].slug,
        internal_name: data.shared.internalName,
        vertical: data.shared.vertical === 'none' ? null : data.shared.vertical,
        form_variant: data.shared.formVariant,
        is_published: data.shared.isPublished,
        noindex: data.shared.noindex,
        content: data[locale].content as never,
        headline_variants: data[locale].variants as never,
        updated_by: userId,
      };
      const { data: existing, error: findError } = await supabase
        .from('landing_pages')
        .select('id')
        .eq('translation_key', key)
        .eq('locale', locale)
        .maybeSingle();
      assertDb(findError, 'saveLanding.find');
      const { error } = existing
        ? await supabase.from('landing_pages').update(row).eq('id', existing.id)
        : await supabase.from('landing_pages').insert(row);
      assertDb(error, 'saveLanding.write');
    }
    expireTags(landingTags());
    return { translationKey: key };
  });
}

export async function deleteLanding(input: unknown) {
  return runStaffAction({ role: 'editor' }, faqKeySchema, input, async ({ supabase }, data) => {
    const { error, count } = await supabase.from('landing_pages').delete({ count: 'exact' }).eq('translation_key', data.translationKey);
    assertDb(error, 'deleteLanding');
    if (!count) throw new ActionError('invalid');
    expireTags(landingTags());
  });
}
