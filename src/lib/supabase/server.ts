import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { sessionCookieOptions } from '@/lib/auth/cookies';
import { readPublicSupabaseEnv } from '@/lib/validation/env';
import type { Database } from './database.types';

/**
 * Per-request client bound to the user's session cookies (admin area, Server
 * Actions, Route Handlers). Uses the publishable key: every query runs under RLS as
 * the signed-in user. Create a new one per request. Returns `null` without config.
 */
export async function createSupabaseServerClient() {
  const env = readPublicSupabaseEnv();
  if (!env) return null;
  const cookieStore = await cookies();

  return createServerClient<Database>(env.url, env.publishableKey, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component: cookies are read-only there. The proxy
          // refreshes the session, so ignoring the write is safe.
        }
      },
    },
  });
}
