import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { AuthShell } from '@/components/admin/AuthShell';
import { ForcedSignOut } from '@/components/admin/ForcedSignOut';
import { LoginForm } from '@/components/admin/LoginForm';
import { adminMessages } from '@/lib/admin/messages';
import { safeAdminNext } from '@/lib/auth/password';
import { StaffAuthError } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';

const { auth } = adminMessages;

export const metadata: Metadata = { title: auth.loginTitle };

const notices: Record<string, string> = {
  salida: auth.signedOut,
  inactive: auth.inactive,
  forbidden: auth.forbidden,
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? safeAdminNext(params.next) : undefined;

  // Already fully signed in: skip the form. A session of a deactivated or non-staff account is
  // detected here, on the server, before anything is cleared.
  const { session, code } = await requireStaff().then(
    (staff) => ({ session: staff, code: null }),
    (error: unknown) => ({ session: null, code: error instanceof StaffAuthError ? error.code : null }),
  );
  if (session) redirect(next ?? '/admin');
  const revoked = code === 'inactive' || code === 'forbidden' ? code : null;

  const notice = [params.estado, params.error, params.reason].find((v): v is string => typeof v === 'string' && v in notices);

  // Guards send revoked sessions here (`?reason=…`). The session is cleared by a same-origin
  // POST (SA-012), and only when the server just confirmed it is revoked: a crafted link
  // cannot sign out a valid staff session.
  const reason = params.reason;
  if (revoked && (reason === 'inactive' || reason === 'forbidden')) {
    return (
      <AuthShell title={auth.loginTitle} lead={auth.loginLead}>
        <Alert tone="warning" className="mb-4">
          {notices[revoked]}
        </Alert>
        <ForcedSignOut reason={revoked} />
      </AuthShell>
    );
  }
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined;

  return (
    <AuthShell
      title={auth.loginTitle}
      lead={auth.loginLead}
      footer={
        <Link href="/admin/recuperar" className="font-bold text-forest underline-offset-4 hover:underline">
          {auth.forgot}
        </Link>
      }
    >
      {notice ? (
        <Alert tone={notice === 'salida' ? 'info' : 'warning'} className="mb-4">
          {notices[notice]}
        </Alert>
      ) : null}
      <LoginForm next={next} siteKey={siteKey} />
    </AuthShell>
  );
}
