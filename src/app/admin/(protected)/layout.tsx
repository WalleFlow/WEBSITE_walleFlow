import { AdminShell } from '@/components/admin/AdminShell';
import { requireStaffPage } from '@/lib/auth/page-guard';

/** Second guard layer: every protected admin route needs an active staff session at aal2. */
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffPage({ aal: 'aal2' });
  return (
    <AdminShell role={staff.role} email={staff.email} name={staff.fullName}>
      {children}
    </AdminShell>
  );
}
