'use server';

import { randomBytes } from 'node:crypto';
import { contentLocales } from '@/content/schema/common';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { faqFormSchema, faqKeySchema, faqOrderSchema, slugKey } from '@/lib/admin/faqs';
import { expireTags } from '@/lib/admin/revalidate';
import { cacheTags } from '@/lib/content/tags';

const faqTags = () => contentLocales.map((locale) => cacheTags.faqs(locale));

/** Creates or updates one FAQ in both languages. */
export async function saveFaq(input: unknown) {
  return runStaffAction({ role: 'editor' }, faqFormSchema, input, async ({ supabase, userId }, data) => {
    let key = data.translationKey;
    let sort: number | undefined;
    if (!key) {
      key = slugKey(data.en.question, randomBytes(3).toString('hex'));
      const { data: last } = await supabase.from('faqs').select('sort').order('sort', { ascending: false }).limit(1).maybeSingle();
      sort = (last?.sort ?? 0) + 10;
    }
    const rows = contentLocales.map((locale) => ({
      translation_key: key,
      locale,
      question: data[locale].question,
      answer_md: data[locale].answer,
      is_published: data.isPublished,
      show_on_home: data.showOnHome,
      pages: data.pages,
      updated_by: userId,
      ...(sort !== undefined ? { sort } : {}),
    }));
    const { error } = await supabase.from('faqs').upsert(rows, { onConflict: 'translation_key,locale' });
    assertDb(error, 'saveFaq');
    expireTags(faqTags());
    return { translationKey: key };
  });
}

/** Applies a new order (sort = position × 10, same for both languages). */
export async function reorderFaqs(input: unknown) {
  return runStaffAction({ role: 'editor' }, faqOrderSchema, input, async ({ supabase }, data) => {
    for (const [index, key] of data.keys.entries()) {
      const { error } = await supabase.from('faqs').update({ sort: (index + 1) * 10 }).eq('translation_key', key);
      assertDb(error, 'reorderFaqs');
    }
    expireTags(faqTags());
  });
}

export async function deleteFaq(input: unknown) {
  return runStaffAction({ role: 'editor' }, faqKeySchema, input, async ({ supabase }, data) => {
    const { error, count } = await supabase.from('faqs').delete({ count: 'exact' }).eq('translation_key', data.translationKey);
    assertDb(error, 'deleteFaq');
    if (!count) throw new ActionError('invalid');
    expireTags(faqTags());
  });
}
