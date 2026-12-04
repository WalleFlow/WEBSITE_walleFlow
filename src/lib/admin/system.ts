import 'server-only';

export type IntegrationKey = 'supabase' | 'supabaseSecret' | 'resend' | 'turnstile' | 'cron' | 'ipSalt' | 'metaCapi' | 'tiktokEvents' | 'siteUrl';

const has = (name: string): boolean => Boolean(process.env[name]?.trim());

/** Which integrations are configured. Only booleans leave this function — never values. */
export function integrationStatus(): Record<IntegrationKey, boolean> {
  return {
    siteUrl: has('NEXT_PUBLIC_SITE_URL'),
    supabase: has('NEXT_PUBLIC_SUPABASE_URL') && has('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
    supabaseSecret: has('SUPABASE_SECRET_KEY'),
    resend: has('RESEND_API_KEY') && has('EMAIL_FROM'),
    turnstile: has('NEXT_PUBLIC_TURNSTILE_SITE_KEY') && has('TURNSTILE_SECRET_KEY'),
    cron: (process.env.CRON_SECRET?.length ?? 0) >= 32,
    ipSalt: has('IP_HASH_SALT'),
    metaCapi: has('META_CAPI_ACCESS_TOKEN'),
    tiktokEvents: has('TIKTOK_EVENTS_ACCESS_TOKEN'),
  };
}

export const HEARTBEAT_STALE_MS = 48 * 60 * 60 * 1000;

export function deploymentInfo(): { env: string | null; commit: string | null } {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.trim();
  return { env: process.env.VERCEL_ENV?.trim() || null, commit: commit ? commit.slice(0, 7) : null };
}
