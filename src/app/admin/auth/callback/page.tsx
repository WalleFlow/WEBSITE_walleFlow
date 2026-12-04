import type { Metadata } from 'next';
import { AuthShell } from '@/components/admin/AuthShell';
import { EmailLinkHandler } from '@/components/admin/EmailLinkHandler';
import { adminMessages } from '@/lib/admin/messages';

const { auth } = adminMessages;

export const metadata: Metadata = { title: auth.confirmTitle };

/** Redirect target of invitation and recovery emails (default Supabase templates). */
export default function CallbackPage() {
  return (
    <AuthShell title={auth.confirmTitle}>
      <EmailLinkHandler />
    </AuthShell>
  );
}
