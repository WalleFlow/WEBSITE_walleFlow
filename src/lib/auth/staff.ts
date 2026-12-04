import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  evaluateStaff,
  StaffAuthError,
  type StaffClaims,
  type StaffIdentity,
  type StaffProfileRow,
  type StaffRequirement,
} from './roles';

export type SessionClient = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

export interface StaffContext extends StaffIdentity {
  /** Supabase client bound to the user's session: every query runs under RLS as them. */
  supabase: SessionClient;
}

/** Minimal surface of the session client used here (keeps the core unit-testable). */
export interface StaffLookupClient {
  auth: {
    getClaims: () => Promise<{
      data: { claims: Record<string, unknown> } | null;
      error: unknown;
    }>;
  };
  from: (table: 'profiles') => {
    select: (columns: string) => {
      eq: (
        column: 'id',
        value: string,
      ) => {
        maybeSingle: () => PromiseLike<{ data: StaffProfileRow | null; error: unknown }>;
      };
    };
  };
}

function toClaims(raw: Record<string, unknown> | undefined): StaffClaims | null {
  if (!raw || typeof raw.sub !== 'string' || raw.sub.length === 0) return null;
  return {
    sub: raw.sub,
    email: typeof raw.email === 'string' ? raw.email : undefined,
    aal: typeof raw.aal === 'string' ? raw.aal : undefined,
  };
}

/**
 * Verifies the session (JWT signature via `getClaims`), loads the caller's profile and
 * applies the requirement. Throws `StaffAuthError` when it is not met.
 */
export async function resolveStaff(
  client: StaffLookupClient,
  requirement: StaffRequirement = {},
): Promise<StaffIdentity> {
  const { data, error } = await client.auth.getClaims();
  const claims = error ? null : toClaims(data?.claims);
  if (!claims) throw new StaffAuthError('unauthenticated');

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('id, email, full_name, role, is_active')
    .eq('id', claims.sub)
    .maybeSingle();
  if (profileError) throw new StaffAuthError('forbidden');

  const decision = evaluateStaff(claims, profile, requirement);
  if (!decision.ok) throw new StaffAuthError(decision.code);
  return decision.identity;
}

/**
 * Server-side guard for the admin. Every protected layout, page, Server Action and
 * Route Handler of `/admin` starts with it. Defaults: any active staff role, `aal2`.
 */
export async function requireStaff(requirement: StaffRequirement = {}): Promise<StaffContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new StaffAuthError('not_configured');
  const identity = await resolveStaff(supabase as unknown as StaffLookupClient, requirement);
  return { ...identity, supabase };
}
