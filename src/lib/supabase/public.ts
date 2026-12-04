import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseEnv } from '@/lib/validation/env';
import type { Database } from './database.types';

export type PublicSupabaseClient = SupabaseClient<Database>;

export interface PublicClientOptions {
  /** Next.js cache tags attached to every request made by this client. */
  tags?: string[];
}

/**
 * Cookie-less client with the publishable key, for public content only (RLS returns
 * published rows). Safe for static rendering: requests go through `fetch` with
 * `cache: 'force-cache'` and the given tags, so pages stay static and are refreshed
 * with `revalidateTag`. Next only stores successful (200) responses, so a failure is
 * never cached. Returns `null` when the Supabase env vars are missing.
 */
export function createPublicClient(options: PublicClientOptions = {}): PublicSupabaseClient | null {
  const env = readPublicSupabaseEnv();
  if (!env) return null;

  const tags = options.tags ?? [];
  const taggedFetch: typeof fetch = (input, init) =>
    fetch(input, {
      ...init,
      cache: 'force-cache',
      next: { tags, revalidate: false },
    } as RequestInit);

  return createClient<Database>(env.url, env.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // No automatic retries: on a transient error the fetchers serve the defaults at once.
    db: { retry: false },
    global: { fetch: taggedFetch },
  });
}
