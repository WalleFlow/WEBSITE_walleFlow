import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/admin/AuthShell';
import { PasswordForm } from '@/components/admin/PasswordForm';
import { adminMessages, fmt } from '@/lib/admin/messages';
import { PASSWORD_MIN } from '@/lib/auth/password';
import { StaffAuthError } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';

const { auth } = adminMessages;

export const metadata: Metadata = { title: auth.passwordTitle };

export default async function PasswordPage() {
  let ctx;
  try {
    ctx = await requireStaff({ aal: 'aal1' });
  } catch (error) {
    if (error instanceof StaffAuthError && (error.code === 'inactive' || error.code === 'forbidden')) {
      redirect(`/admin/auth/signout?reason=${error.code}`);
    }
    redirect('/admin/login');
  }
  // Users who already have MFA must pass the challenge before changing their password.
  if (ctx.aal !== 'aal2') {
    const { data } = await ctx.supabase.auth.mfa.listFactors();
    if (data?.totp.some((f) => f.status === 'verified')) redirect('/admin/mfa?next=/admin/password');
  }
  return (
    <AuthShell title={auth.passwordTitle} lead={fmt(auth.passwordLead, { min: PASSWORD_MIN })}>
      <PasswordForm />
    </AuthShell>
  );
}
