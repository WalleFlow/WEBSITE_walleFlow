import 'server-only';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { contentLocales } from '@/content/schema/common';
import { cacheTags } from '@/lib/content/tags';
import { createAdminClient, type AdminSupabaseClient } from '@/lib/supabase/admin';
import { readCronSecret } from '@/lib/validation/env';
import { isAuthorizedCronRequest } from './cron-auth';

/** Retention for heartbeat rows, rate-limit hits and spam leads (docs/06). */
export const RETENTION_DAYS = 30;

/** Orphan media (SA-011, D-065): storage objects with no `public.media` row, older than this. */
export const ORPHAN_MEDIA_MIN_AGE_MS = 24 * 60 * 60 * 1000;
/** Work cap per run: objects listed (pages of ORPHAN_PAGE_SIZE) and objects deleted. */
export const ORPHAN_SCAN_LIMIT = 2_000;
export const ORPHAN_DELETE_LIMIT = 200;
const ORPHAN_PAGE_SIZE = 100;
const MEDIA_BUCKET = 'media';

export interface OrphanSweep {
  scanned: number;
  deleted: number;
  ok: boolean;
}

/**
 * Deletes objects of the `media` bucket that were never finalized (no row in `public.media`)
 * and are older than 24 h: an upload URL issued but never validated by `finalizeUpload` must not
 * leave unvalidated bytes in the public bucket. Root-level files only (uploads use
 * `<uuid>.<ext>`); folders are skipped. Never throws; logs counts only.
 */
export async function sweepOrphanMedia(
  db: AdminSupabaseClient,
  now: Date = new Date(),
): Promise<OrphanSweep> {
  const cutoff = now.getTime() - ORPHAN_MEDIA_MIN_AGE_MS;
  let scanned = 0;
  let deleted = 0;
  try {
    for (let offset = 0; offset < ORPHAN_SCAN_LIMIT && deleted < ORPHAN_DELETE_LIMIT; ) {
      const { data: objects, error } = await db.storage.from(MEDIA_BUCKET).list('', {
        limit: ORPHAN_PAGE_SIZE,
        offset,
        sortBy: { column: 'created_at', order: 'asc' },
      });
      if (error) throw new Error('list');
      const page = objects ?? [];
      scanned += page.length;
      // Old enough files (folders have no id). Sorted by age: once one is too young, stop.
      const old = page.filter((object) => {
        const created = Date.parse(object.created_at ?? '');
        return Boolean(object.id) && Number.isFinite(created) && created < cutoff;
      });
      const names = old.map((object) => object.name);
      if (names.length > 0) {
        const { data: rows, error: rowsError } = await db
          .from('media')
          .select('path')
          .in('path', names);
        if (rowsError) throw new Error('rows');
        const known = new Set((rows ?? []).map((row) => row.path));
        const orphans = names.filter((name) => !known.has(name)).slice(0, ORPHAN_DELETE_LIMIT - deleted);
        if (orphans.length > 0) {
          const { data: removed, error: removeError } = await db.storage
            .from(MEDIA_BUCKET)
            .remove(orphans);
          if (removeError) throw new Error('remove');
          deleted += removed?.length ?? 0;
          // Removed objects shift the listing: step back by what disappeared.
          offset -= removed?.length ?? 0;
        }
      }
      const reachedYoung = page.some(
        (object) => Boolean(object.id) && !(Date.parse(object.created_at ?? '') < cutoff),
      );
      if (page.length < ORPHAN_PAGE_SIZE || reachedYoung) break;
      offset += page.length;
    }
  } catch (error) {
    console.error('[cron] heartbeat: orphan media sweep failed', {
      step: error instanceof Error ? error.message : 'unknown',
      scanned,
      deleted,
    });
    return { scanned, deleted, ok: false };
  }
  if (deleted > 0) console.info('[cron] heartbeat: orphan media removed', { scanned, deleted });
  return { scanned, deleted, ok: true };
}

export interface ScheduledPublish {
  published: number;
  ok: boolean;
}

/**
 * D-070: articles saved as `scheduled` go live once `published_at` has passed. Idempotent (only
 * rows still `scheduled` change) and non-fatal; the posts cache tags expire when anything moved.
 */
export async function publishScheduledPosts(
  db: AdminSupabaseClient,
  now: Date = new Date(),
): Promise<ScheduledPublish> {
  try {
    const { data, error } = await db
      .from('posts')
      .update({ status: 'published' })
      .eq('status', 'scheduled')
      .lte('published_at', now.toISOString())
      .select('id');
    if (error) throw new Error(error.code);
    const published = data?.length ?? 0;
    if (published > 0) {
      for (const locale of contentLocales) {
        try {
          revalidateTag(cacheTags.posts(locale), { expire: 0 });
        } catch {
          // Outside a request scope (tests) there is no cache to expire.
        }
      }
      console.info('[cron] heartbeat: scheduled posts published', { published });
    }
    return { published, ok: true };
  } catch (error) {
    console.error('[cron] heartbeat: scheduled publish failed', {
      code: error instanceof Error ? error.message : 'unknown',
    });
    return { published: 0, ok: false };
  }
}

const sourceSchema = z.enum(['vercel-cron', 'github-actions', 'manual']).catch('vercel-cron');

const noStore = { 'Cache-Control': 'no-store' } as const;

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { ...noStore, ...headers } });
}

export function methodNotAllowed(): Response {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'GET' });
}

/**
 * Daily heartbeat: a real write so the free Supabase plan never pauses the project,
 * plus the 30-day retention purge. Errors are logged without personal data.
 */
export async function handleHeartbeat(request: Request): Promise<Response> {
  const secret = readCronSecret();
  if (!secret) {
    console.error('[cron] heartbeat: CRON_SECRET is not configured');
    return json({ ok: false, error: 'not_configured' }, 503);
  }
  if (!isAuthorizedCronRequest(request.headers.get('authorization'), secret)) {
    return json({ ok: false, error: 'unauthorized' }, 401);
  }
  const db = createAdminClient();
  if (!db) {
    console.error('[cron] heartbeat: Supabase server credentials are not configured');
    return json({ ok: false, error: 'not_configured' }, 503);
  }

  const source = sourceSchema.parse(new URL(request.url).searchParams.get('source') ?? undefined);
  const at = new Date();
  const { error: insertError } = await db
    .from('heartbeat')
    .insert({ source, pinged_at: at.toISOString() });
  if (insertError) {
    console.error('[cron] heartbeat: insert failed', { code: insertError.code });
    return json({ ok: false, error: 'db_error' }, 500);
  }

  const cutoff = new Date(at.getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const purges = await Promise.all([
    db.from('heartbeat').delete().lt('pinged_at', cutoff),
    db.from('rate_limit_hits').delete().lt('created_at', cutoff),
    db.from('leads').delete().eq('status', 'spam').lt('created_at', cutoff),
  ]);
  const purgeFailed = purges.some((result) => result.error);
  if (purgeFailed) {
    console.error('[cron] heartbeat: retention purge failed', {
      codes: purges.map((result) => result.error?.code ?? 'ok').join(','),
    });
  }

  // Maintenance that must never fail the heartbeat itself.
  const [media, posts] = await Promise.all([sweepOrphanMedia(db, at), publishScheduledPosts(db, at)]);

  return json(
    {
      ok: true,
      at: at.toISOString(),
      purged: !purgeFailed,
      orphanMedia: { deleted: media.deleted, ok: media.ok },
      scheduledPosts: { published: posts.published, ok: posts.ok },
    },
    200,
  );
}
