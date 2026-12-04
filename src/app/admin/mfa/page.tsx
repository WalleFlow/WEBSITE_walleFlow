import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/admin/AuthShell';
import { MfaChallenge } from '@/components/admin/MfaChallenge';
import { MfaEnroll } from '@/components/admin/MfaEnroll';
import { SignOutButton } from '@/components/admin/SignOutButton';
import { adminMessages } from '@/lib/admin/messages';
import { safeAdminNext } from '@/lib/auth/password';
import { StaffAuthError } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';

const { auth } = adminMessages;

export const metadata: Metadata = { title: auth.mfaChallengeTitle };

export default async function MfaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? safeAdminNext(params.next) : undefined;

  let ctx;
  try {
    ctx = await requireStaff({ aal: 'aal1' });
  } catch (error) {
    if (error instanceof StaffAuthError && (error.code === 'inactive' || error.code === 'forbidden')) {
      redirect(`/admin/auth/signout?reason=${error.code}`);
    }
    redirect('/admin/login');
  }

  const { data, error } = await ctx.supabase.auth.mfa.listFactors();
  const hasFactor = !error && data.totp.some((f) => f.status === 'verified');
  if (ctx.aal === 'aal2' && hasFactor) redirect(next ?? '/admin');

  const footer = (
    <div className="flex flex-col items-center gap-3">
      {hasFactor ? <p className="max-w-[36ch]">{auth.mfaLost}</p> : null}
      <SignOutButton className="font-bold text-forest hover:underline" />
    </div>
  );

  return hasFactor ? (
    <AuthShell title={auth.mfaChallengeTitle} lead={auth.mfaChallengeLead} footer={footer}>
      <MfaChallenge next={next} />
    </AuthShell>
  ) : (
    <AuthShell title={auth.mfaEnrollTitle} lead={auth.mfaEnrollLead} footer={footer}>
      <MfaEnroll next={next} />
    </AuthShell>
  );
}
