import type { Metadata } from 'next';
import { AuthShell } from '@/components/admin/AuthShell';
import { ConfirmLinkForm } from '@/components/admin/ConfirmLinkForm';
import { Alert } from '@/components/ui/Alert';
import { adminMessages } from '@/lib/admin/messages';

const { auth } = adminMessages;

export const metadata: Metadata = { title: auth.confirmTitle };

/** Target of the custom email templates: `/admin/auth/confirm?token_hash=…&type=invite|recovery`. */
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const tokenHash = typeof params.token_hash === 'string' ? params.token_hash : null;
  const type = typeof params.type === 'string' ? params.type : null;
  return (
    <AuthShell title={auth.confirmTitle} lead={auth.confirmLead}>
      {tokenHash && type ? <ConfirmLinkForm tokenHash={tokenHash} type={type} /> : <Alert tone="warning">{auth.linkInvalid}</Alert>}
    </AuthShell>
  );
}
