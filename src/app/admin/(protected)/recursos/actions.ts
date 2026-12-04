'use server';

import { randomBytes } from 'node:crypto';
import { contentLocales } from '@/content/schema/common';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { faqKeySchema, slugKey } from '@/lib/admin/faqs';
import { miamiLocalToIso, parseTags, postFormSchema } from '@/lib/admin/posts';
import { expireTags } from '@/lib/admin/revalidate';
import { cacheTags } from '@/lib/content/tags';

export async function savePost(input: unknown) {
  return runStaffAction({ role: 'editor' }, postFormSchema, input, async ({ supabase, userId }, data) => {
    const firstTitle = data.en.enabled ? data.en.title : data.es.title;
    const key = data.translationKey ?? slugKey(firstTitle, randomBytes(3).toString('hex'));
    for (const locale of contentLocales) {
      const value = data[locale];
      const { data: existing, error: findError } = await supabase
        .from('posts')
        .select('id')
        .eq('translation_key', key)
        .eq('locale', locale)
        .maybeSingle();
      assertDb(findError, 'savePost.find');
      if (!value.enabled) {
        if (existing) {
          const { error } = await supabase.from('posts').delete().eq('id', existing.id);
          assertDb(error, 'savePost.removeLocale');
        }
        continue;
      }
      const row = {
        translation_key: key,
        locale,
        slug: value.slug,
        title: value.title,
        excerpt: value.excerpt,
        body_md: value.bodyMd,
        cover_path: value.coverPath || null,
        cover_alt: value.coverAlt || null,
        tags: parseTags(value.tags),
        author_name: value.authorName,
        status: value.status,
        published_at: value.publishedAt ? miamiLocalToIso(value.publishedAt) : null,
        seo_title: value.seoTitle || null,
        seo_description: value.seoDescription || null,
        og_image_path: value.ogImagePath || null,
        updated_by: userId,
      };
      const { error } = existing
        ? await supabase.from('posts').update(row).eq('id', existing.id)
        : await supabase.from('posts').insert(row);
      assertDb(error, 'savePost.write');
    }
    expireTags(contentLocales.map((locale) => cacheTags.posts(locale)));
    return { translationKey: key };
  });
}

export async function deletePost(input: unknown) {
  return runStaffAction({ role: 'editor' }, faqKeySchema, input, async ({ supabase }, data) => {
    const { error, count } = await supabase.from('posts').delete({ count: 'exact' }).eq('translation_key', data.translationKey);
    assertDb(error, 'deletePost');
    if (!count) throw new ActionError('invalid');
    expireTags(contentLocales.map((locale) => cacheTags.posts(locale)));
  });
}
