'use client';

import { createBrowserClient } from '@supabase/ssr';
import { readPublicSupabaseEnv } from '@/lib/validation/env';
import type { Database } from './database.types';

/**
 * Browser client (publishable key, session in cookies) for client islands of the
 * admin. Returns `null` when the public Supabase env vars are missing.
 */
export function createSupabaseBrowserClient() {
  const env = readPublicSupabaseEnv();
  if (!env) return null;
  return createBrowserClient<Database>(env.url, env.publishableKey);
}
