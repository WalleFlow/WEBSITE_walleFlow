'use client';

import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { adminMessages } from '@/lib/admin/messages';
import { completeEmailLink } from '@/lib/auth/actions';
import { authErrorText } from './LoginForm';

const { auth } = adminMessages;

/**
 * Token-hash links (custom email templates). The token is spent only when the person
 * presses the button, so link scanners that prefetch the URL cannot consume it.
 */
export function ConfirmLinkForm({ tokenHash, type }: { tokenHash: string; type: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    const result = await completeEmailLink({ kind: 'token_hash', tokenHash, type });
    if (result.ok) {
      window.location.replace(result.redirectTo);
      return;
    }
    setBusy(false);
    setError(authErrorText(result.error));
  }
  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <Alert tone="warning" live>
          {error}
        </Alert>
      ) : null}
      <Button onClick={run} disabled={busy} className="w-full">
        {auth.confirmSubmit}
      </Button>
    </div>
  );
}
