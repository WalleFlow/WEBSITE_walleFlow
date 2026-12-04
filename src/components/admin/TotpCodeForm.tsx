'use client';

import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { adminMessages } from '@/lib/admin/messages';
import type { AuthResult } from '@/lib/auth/actions';
import { authErrorText } from './LoginForm';

const { auth } = adminMessages;

/** Six-digit code input shared by MFA enrolment and challenge. */
export function TotpCodeForm({ onVerify, autoFocus = true }: { onVerify: (code: string) => Promise<AuthResult>; autoFocus?: boolean }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError(auth.mfaInvalid);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await onVerify(code);
    if (result.ok) {
      window.location.assign(result.redirectTo);
      return;
    }
    setBusy(false);
    setCode('');
    setError(authErrorText(result.error));
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error ? (
        <Alert tone="warning" live>
          {error}
        </Alert>
      ) : null}
      <Field id="code" label={auth.mfaCode}>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          autoFocus={autoFocus}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy('code', {})}
          className="h-12 text-center text-[1.375rem] font-bold tracking-[0.4em] tabular-nums"
        />
      </Field>
      <Button type="submit" disabled={busy || code.length !== 6} className="w-full">
        {busy ? auth.mfaVerifying : auth.mfaVerify}
      </Button>
    </form>
  );
}
