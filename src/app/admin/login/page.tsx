import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { AuthShell } from '@/components/admin/AuthShell';
import { LoginForm } from '@/components/admin/LoginForm';
import { adminMessages } from '@/lib/admin/messages';
import { safeAdminNext } from '@/lib/auth/password';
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

  // Already fully signed in: skip the form.
  const session = await requireStaff().catch(() => null);
  if (session) redirect(next ?? '/admin');

  const notice = [params.estado, params.error].find((v): v is string => typeof v === 'string' && v in notices);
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
