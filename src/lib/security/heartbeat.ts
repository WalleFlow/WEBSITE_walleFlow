import 'server-only';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { readCronSecret } from '@/lib/validation/env';
import { isAuthorizedCronRequest } from './cron-auth';

/** Retention for heartbeat rows, rate-limit hits and spam leads (docs/06). */
export const RETENTION_DAYS = 30;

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

  return json({ ok: true, at: at.toISOString(), purged: !purgeFailed }, 200);
}
