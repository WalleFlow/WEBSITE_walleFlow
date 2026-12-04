/**
 * Server-side log for content fallbacks. Only technical context (fetcher, keys,
 * reason, Postgres/PostgREST code) — never row contents or personal data.
 */
export type FallbackReason = 'not_configured' | 'db_error' | 'missing' | 'invalid' | 'exception';

export function logContentFallback(
  fetcher: string,
  reason: FallbackReason,
  context: Record<string, string | number | undefined> = {},
): void {
  // Missing config is the expected state in CI and local builds without Supabase.
  if (reason === 'not_configured') return;
  const level = reason === 'missing' ? 'warn' : 'error';
  console[level](`[content] ${fetcher}: using defaults (${reason})`, context);
}
