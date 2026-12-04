import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/admin/AuthShell';
import { RecoveryForm } from '@/components/admin/RecoveryForm';
import { adminMessages } from '@/lib/admin/messages';

const { auth } = adminMessages;

export const metadata: Metadata = { title: auth.recoverTitle };

export default function RecoveryPage() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined;
  return (
    <AuthShell
      title={auth.recoverTitle}
      lead={auth.recoverLead}
      footer={
        <Link href="/admin/login" className="font-bold text-forest underline-offset-4 hover:underline">
          {auth.backToLogin}
        </Link>
      }
    >
      <RecoveryForm siteKey={siteKey} />
    </AuthShell>
  );
}
