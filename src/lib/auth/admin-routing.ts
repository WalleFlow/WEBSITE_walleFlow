/**
 * Proxy decision for `/admin/**` (first of the three guard layers; the protected layout
 * and every Server Action re-check on the server). Pure, so it is unit-tested.
 */
export const ADMIN_PUBLIC_PATHS = ['/admin/login', '/admin/recuperar', '/admin/auth'] as const;
/** Reachable with an `aal1` session: MFA enrolment/challenge and setting a password. */
export const ADMIN_AAL1_PATHS = ['/admin/mfa', '/admin/password'] as const;

function matches(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export interface AdminSessionState {
  /** Verified user id from the JWT, or null without a valid session. */
  userId: string | null;
  aal: string | null;
}

/** Returns the path to redirect to, or `null` to let the request through. */
export function decideAdminRedirect(pathname: string, session: AdminSessionState): string | null {
  if (matches(pathname, ADMIN_PUBLIC_PATHS)) return null;
  if (!session.userId) {
    const next = pathname === '/admin' ? '' : `?next=${encodeURIComponent(pathname)}`;
    return `/admin/login${next}`;
  }
  if (matches(pathname, ADMIN_AAL1_PATHS)) return null;
  if (session.aal !== 'aal2') return '/admin/mfa';
  return null;
}
