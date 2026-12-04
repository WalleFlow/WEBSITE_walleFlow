import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readSecretSupabaseEnv } from '@/lib/validation/env';
import type { Database } from './database.types';

export type AdminSupabaseClient = SupabaseClient<Database>;

/**
 * Privileged client with the SECRET key: bypasses RLS. Server code only (lead
 * inserts, heartbeat, private settings). Never import it from a client component —
 * `server-only` turns that into a build error. Returns `null` without config.
 */
export function createAdminClient(): AdminSupabaseClient | null {
  const env = readSecretSupabaseEnv();
  if (!env) return null;
  return createClient<Database>(env.url, env.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      // Never let Next cache privileged reads or writes.
      fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
    },
  });
}
