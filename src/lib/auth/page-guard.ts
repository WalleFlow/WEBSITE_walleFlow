import 'server-only';
import { redirect } from 'next/navigation';
import { StaffAuthError, type StaffRequirement } from './roles';
import { requireStaff, type StaffContext } from './staff';

/**
 * Guard for Server Components (layouts and pages). Redirects instead of throwing:
 * no session → login; aal1 → MFA; inactive → login with `reason`, where the revoked session is
 * cleared with a same-origin POST (SA-012); wrong role → dashboard with an "access denied" notice.
 */
export async function requireStaffPage(requirement: StaffRequirement = {}): Promise<StaffContext> {
  try {
    return await requireStaff(requirement);
  } catch (error) {
    if (!(error instanceof StaffAuthError)) throw error;
    switch (error.code) {
      case 'unauthenticated':
      case 'not_configured':
        return redirect('/admin/login');
      case 'mfa_required':
        return redirect('/admin/mfa');
      case 'inactive':
        return redirect('/admin/login?reason=inactive');
      case 'forbidden':
        if (requirement.role === 'admin') return redirect('/admin?acceso=denegado');
        return redirect('/admin/login?reason=forbidden');
    }
  }
}
