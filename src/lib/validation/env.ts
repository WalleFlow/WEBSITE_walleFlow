import { z } from 'zod';

/**
 * Environment validation. Never log the values: callers only learn whether a
 * configuration is usable, and error messages name variables, not contents.
 */

const supabaseUrl = z.url({ protocol: /^https?$/ });
const nonEmpty = z.string().trim().min(1);

const publicSupabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: nonEmpty,
});

export interface PublicSupabaseEnv {
  url: string;
  publishableKey: string;
}

/** Publishable Supabase config, or `null` when it is missing or malformed. */
export function readPublicSupabaseEnv(): PublicSupabaseEnv | null {
  const parsed = publicSupabaseEnvSchema.safeParse({
    // Literal accesses so Next can inline NEXT_PUBLIC_* values in client bundles.
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!parsed.success) return null;
  return {
    url: parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

const secretSupabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
  SUPABASE_SECRET_KEY: nonEmpty,
});

export interface SecretSupabaseEnv {
  url: string;
  secretKey: string;
}

/** Server-only Supabase config (secret key), or `null` when missing. */
export function readSecretSupabaseEnv(
  env: Record<string, string | undefined> = process.env,
): SecretSupabaseEnv | null {
  const parsed = secretSupabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY: env.SUPABASE_SECRET_KEY,
  });
  if (!parsed.success) return null;
  return {
    url: parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    secretKey: parsed.data.SUPABASE_SECRET_KEY,
  };
}

/** Cron secret (min. 32 chars), or `null` when missing or too short. */
export function readCronSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const parsed = z.string().min(32).safeParse(env.CRON_SECRET);
  return parsed.success ? parsed.data : null;
}
