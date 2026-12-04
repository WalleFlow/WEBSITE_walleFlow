import { z } from 'zod';

/** Staff roles stored in `profiles.role` (docs/04). */
export const staffRoles = ['admin', 'editor'] as const;
export const staffRoleSchema = z.enum(staffRoles);
export type StaffRole = z.infer<typeof staffRoleSchema>;

export type Aal = 'aal1' | 'aal2';

export interface StaffRequirement {
  /** Minimum role. `editor` = any active staff member; `admin` = admins only. */
  role?: StaffRole;
  /** Minimum assurance level of the session. Defaults to `aal2` (MFA verified). */
  aal?: Aal;
}

export type StaffErrorCode =
  | 'not_configured'
  | 'unauthenticated'
  | 'inactive'
  | 'mfa_required'
  | 'forbidden';

export class StaffAuthError extends Error {
  readonly code: StaffErrorCode;
  constructor(code: StaffErrorCode) {
    super(`staff_auth:${code}`);
    this.name = 'StaffAuthError';
    this.code = code;
  }
}

export interface StaffClaims {
  sub: string;
  email?: string;
  aal?: string;
}

export interface StaffProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
}

export interface StaffIdentity {
  userId: string;
  email: string;
  fullName: string | null;
  role: StaffRole;
  aal: Aal;
}

export type StaffDecision =
  | { ok: true; identity: StaffIdentity }
  | { ok: false; code: StaffErrorCode };

/**
 * Pure decision used by `requireStaff`: given the verified JWT claims and the caller's
 * profile row, decide whether the requirement is met. Order matters: a missing session
 * is reported before MFA, and an inactive profile before anything role-related, so a
 * deactivated user is always locked out.
 */
export function evaluateStaff(
  claims: StaffClaims | null,
  profile: StaffProfileRow | null,
  requirement: StaffRequirement = {},
): StaffDecision {
  const wantAal = requirement.aal ?? 'aal2';
  const wantRole = requirement.role ?? 'editor';

  if (!claims?.sub) return { ok: false, code: 'unauthenticated' };
  if (!profile || profile.id !== claims.sub) return { ok: false, code: 'forbidden' };
  if (!profile.is_active) return { ok: false, code: 'inactive' };

  const role = staffRoleSchema.safeParse(profile.role);
  if (!role.success) return { ok: false, code: 'forbidden' };

  const aal: Aal = claims.aal === 'aal2' ? 'aal2' : 'aal1';
  if (wantAal === 'aal2' && aal !== 'aal2') return { ok: false, code: 'mfa_required' };
  if (wantRole === 'admin' && role.data !== 'admin') return { ok: false, code: 'forbidden' };

  return {
    ok: true,
    identity: {
      userId: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: role.data,
      aal,
    },
  };
}
