import 'server-only';
import { privateSettingsSchema } from '@/content/schema/settings';
import type { RateLimitStore } from '@/lib/security/rate-limit';
import type { AdminSupabaseClient } from '@/lib/supabase/admin';
import type { Database } from '@/lib/supabase/database.types';

/** Supabase-backed persistence for the lead pipeline (secret key; RLS bypassed on purpose). */

export type LeadInsert = Database['public']['Tables']['leads']['Insert'];

export function supabaseRateLimitStore(db: AdminSupabaseClient): RateLimitStore {
  return {
    async countSince(key, since) {
      const { count, error } = await db
        .from('rate_limit_hits')
        .select('id', { count: 'exact', head: true })
        .eq('key', key)
        .gte('created_at', since.toISOString());
      if (error) throw new Error(`rate_limit_count:${error.code}`);
      return count ?? 0;
    },
    async record(keys, at) {
      const { error } = await db
        .from('rate_limit_hits')
        .insert(keys.map((key) => ({ key, created_at: at.toISOString() })));
      if (error) throw new Error(`rate_limit_record:${error.code}`);
    },
  };
}

export type InsertLeadResult =
  | { status: 'inserted'; id: string }
  | { status: 'duplicate' }
  | { status: 'failed'; code: string };

export async function insertLead(db: AdminSupabaseClient, row: LeadInsert): Promise<InsertLeadResult> {
  const { data, error } = await db.from('leads').insert(row).select('id').single();
  if (error) {
    // Unique event_id: the same submission arrived twice (double click, retry).
    if (error.code === '23505') return { status: 'duplicate' };
    return { status: 'failed', code: error.code };
  }
  return { status: 'inserted', id: data.id };
}

/** Lead recipients from `private_settings` (D-016). Empty list when missing or invalid. */
export async function leadRecipients(db: AdminSupabaseClient): Promise<string[]> {
  const { data, error } = await db.from('private_settings').select('data').eq('id', 1).maybeSingle();
  if (error || !data) {
    console.error('[lead] recipients unavailable', { code: error?.code ?? 'missing' });
    return [];
  }
  const parsed = privateSettingsSchema.safeParse(data.data);
  if (!parsed.success) {
    console.error('[lead] recipients invalid');
    return [];
  }
  return parsed.data.leadRecipients;
}
