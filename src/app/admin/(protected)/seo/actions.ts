'use server';

import { contentLocales } from '@/content/schema/common';
import { assertDb, runStaffAction } from '@/lib/admin/action';
import { expireTags } from '@/lib/admin/revalidate';
import { redirectFormSchema, redirectIdSchema, redirectToggleSchema, seoFormSchema } from '@/lib/admin/seo';
import { cacheTags } from '@/lib/content/tags';

export async function saveSeo(input: unknown) {
  return runStaffAction({ role: 'editor' }, seoFormSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase.from('seo_pages').upsert(
      contentLocales.map((locale) => ({
        route_key: data.route,
        locale,
        title: data[locale].title,
        description: data[locale].description,
        noindex: data[locale].noindex,
        canonical: data[locale].canonical || null,
        og_image_path: data[locale].ogImagePath || null,
        updated_by: userId,
      })),
      { onConflict: 'route_key,locale' },
    );
    assertDb(error, 'saveSeo');
    expireTags([cacheTags.seo()]);
  });
}

export async function createRedirect(input: unknown) {
  return runStaffAction({ role: 'editor' }, redirectFormSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase
      .from('redirects')
      .insert({ source: data.source, destination: data.destination, permanent: data.permanent, is_active: true, updated_by: userId });
    assertDb(error, 'createRedirect');
    expireTags([cacheTags.redirects()]);
  });
}

export async function toggleRedirect(input: unknown) {
  return runStaffAction({ role: 'editor' }, redirectToggleSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase.from('redirects').update({ is_active: data.isActive, updated_by: userId }).eq('id', data.id);
    assertDb(error, 'toggleRedirect');
    expireTags([cacheTags.redirects()]);
  });
}

export async function deleteRedirect(input: unknown) {
  return runStaffAction({ role: 'editor' }, redirectIdSchema, input, async ({ supabase }, data) => {
    const { error } = await supabase.from('redirects').delete().eq('id', data.id);
    assertDb(error, 'deleteRedirect');
    expireTags([cacheTags.redirects()]);
  });
}
