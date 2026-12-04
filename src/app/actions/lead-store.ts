import 'server-only';
import { privateSettingsSchema } from '@/content/schema/settings';
import type { RateLimitStore } from '@/lib/security/rate-limit';
import type { AdminSupabaseClient } from '@/lib/supabase/admin';
import type { Database } from '@/lib/supabase/database.types';

/** Supabase-backed persistence for the lead pipeline (secret key; RLS bypassed on purpose). */

export type LeadInsert = Database['public']['Tables']['leads']['Insert'];

/** Atomic limiter: one RPC per decision (`public.consume_rate_limit`, service_role only). */
export function supabaseRateLimitStore(db: AdminSupabaseClient): RateLimitStore {
  return {
    async consume(rules) {
      const { data, error } = await db.rpc('consume_rate_limit', {
        p_keys: rules.map((rule) => rule.key),
        p_window_seconds: rules.map((rule) => Math.max(1, Math.ceil(rule.windowMs / 1_000))),
        p_limits: rules.map((rule) => rule.limit),
      });
      if (error) throw new Error(`rate_limit:${error.code}`);
      if (typeof data !== 'number') throw new Error('rate_limit:shape');
      return data;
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
