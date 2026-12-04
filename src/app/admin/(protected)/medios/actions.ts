'use server';

import { randomUUID } from 'node:crypto';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { extensionForMime, validateImageUpload, type UploadRejection } from '@/lib/admin/image';
import { finalizeUploadSchema, mediaAltSchema, mediaIdSchema, uploadSlotSchema } from '@/lib/admin/media';
import type { SessionClient } from '@/lib/auth/staff';

/**
 * Upload flow (keeps 5 MB files off the Server Action body limit):
 * 1. createUploadSlot: staff gets a one-time signed upload URL for a server-generated
 *    UUID name (the bucket itself also enforces 5 MB and raster MIME types);
 * 2. the browser PUTs the file to Storage;
 * 3. finalizeUpload: the server downloads the object, checks the real type by magic
 *    bytes and the size, deletes it if invalid, and only then registers it in `media`.
 */
export async function createUploadSlot(input: unknown) {
  return runStaffAction({ role: 'editor' }, uploadSlotSchema, input, async ({ supabase }, data) => {
    const path = `${randomUUID()}.${extensionForMime[data.mime]}`;
    const { data: signed, error } = await supabase.storage.from('media').createSignedUploadUrl(path);
    if (error || !signed) {
      console.error('[admin] createUploadSlot failed', { name: error?.name });
      throw new ActionError('db_error');
    }
    return { path, signedUrl: signed.signedUrl };
  });
}

export type FinalizeResult = { ok: true } | { ok: false; reason: UploadRejection | 'upload' };

export async function finalizeUpload(input: unknown) {
  return runStaffAction({ role: 'editor' }, finalizeUploadSchema, input, async ({ supabase, userId }, data): Promise<FinalizeResult> => {
    const { data: blob, error } = await supabase.storage.from('media').download(data.path);
    if (error || !blob) return { ok: false, reason: 'upload' };
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const ext = data.path.split('.').pop() as string;
    const expected = Object.entries(extensionForMime).find(([, e]) => e === ext)?.[0];
    const check = validateImageUpload(bytes, expected);
    if (!check.ok) {
      await supabase.storage.from('media').remove([data.path]);
      return { ok: false, reason: check.reason };
    }
    const { error: insertError } = await supabase.from('media').insert({
      path: data.path,
      alt_en: data.altEn,
      alt_es: data.altEs,
      width: check.image.width,
      height: check.image.height,
      mime: check.image.mime,
      size_bytes: bytes.length,
      updated_by: userId,
    });
    if (insertError) {
      await supabase.storage.from('media').remove([data.path]);
      assertDb(insertError, 'finalizeUpload');
    }
    return { ok: true };
  });
}

export async function updateMediaAlt(input: unknown) {
  return runStaffAction({ role: 'editor' }, mediaAltSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase.from('media').update({ alt_en: data.altEn, alt_es: data.altEs, updated_by: userId }).eq('id', data.id);
    assertDb(error, 'updateMediaAlt');
  });
}

async function isMediaInUse(supabase: SessionClient, path: string): Promise<boolean> {
  const [seo, postsCover, postsOg, landings, sections, settings] = await Promise.all([
    supabase.from('seo_pages').select('id', { count: 'exact', head: true }).eq('og_image_path', path),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('cover_path', path),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('og_image_path', path),
    supabase.from('landing_pages').select('content'),
    supabase.from('content_sections').select('data'),
    supabase.from('site_settings').select('data'),
  ]);
  for (const result of [seo, postsCover, postsOg, landings, sections, settings]) {
    if (result.error) throw new ActionError('db_error');
  }
  if ((seo.count ?? 0) + (postsCover.count ?? 0) + (postsOg.count ?? 0) > 0) return true;
  const blobs = [
    ...(landings.data ?? []).map((r) => JSON.stringify(r.content)),
    ...(sections.data ?? []).map((r) => JSON.stringify(r.data)),
    ...(settings.data ?? []).map((r) => JSON.stringify(r.data)),
  ];
  return blobs.some((text) => text.includes(path));
}

/** Deletes an image only when nothing references it. */
export async function deleteMedia(input: unknown) {
  return runStaffAction({ role: 'editor' }, mediaIdSchema, input, async ({ supabase }, data) => {
    const { data: row, error } = await supabase.from('media').select('path').eq('id', data.id).maybeSingle();
    assertDb(error, 'deleteMedia.find');
    if (!row) throw new ActionError('invalid');
    if (await isMediaInUse(supabase, row.path)) throw new ActionError('in_use');
    const { error: storageError } = await supabase.storage.from('media').remove([row.path]);
    if (storageError) throw new ActionError('db_error');
    const { error: deleteError } = await supabase.from('media').delete().eq('id', data.id);
    assertDb(deleteError, 'deleteMedia');
  });
}
