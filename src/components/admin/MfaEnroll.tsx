'use client';

import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { adminMessages } from '@/lib/admin/messages';
import { startTotpEnrollment, verifyTotpEnrollment } from '@/lib/auth/actions';
import { authErrorText } from './LoginForm';
import { TotpCodeForm } from './TotpCodeForm';

const { auth } = adminMessages;

interface Enrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function MfaEnroll({ next }: { next?: string }) {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setError(null);
    const result = await startTotpEnrollment();
    setBusy(false);
    if (result.ok) setEnrollment(result);
    else setError(authErrorText(result.error));
  }

  if (!enrollment) {
    return (
      <div className="flex flex-col gap-4">
        {error ? (
          <Alert tone="warning" live>
            {error}
          </Alert>
        ) : null}
        <Button onClick={start} disabled={busy} className="w-full">
          {auth.mfaEnrollStart}
        </Button>
      </div>
    );
  }

  // Supabase returns the QR code as an SVG data URI; it is shown as an image (never inlined).
  const qrSrc = enrollment.qrCode.startsWith('data:image/svg+xml')
    ? enrollment.qrCode
    : `data:image/svg+xml;utf-8,${encodeURIComponent(enrollment.qrCode)}`;

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-col gap-4 text-[0.9375rem]">
        <li>
          <p className="font-bold">1. {auth.mfaEnrollStep1}</p>
          <div className="mt-3 flex justify-center rounded-[12px] border border-forest/10 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URI from Supabase, not optimizable */}
            <img src={qrSrc} alt={auth.mfaQrAlt} width={184} height={184} className="size-[184px]" />
          </div>
          <p className="mt-3 text-[0.8125rem] text-muted">{auth.mfaEnrollManual}</p>
          <code data-testid="totp-secret" className="mt-1 block rounded-[8px] bg-mist px-2.5 py-2 text-center font-mono text-[0.8125rem] tracking-[0.08em] break-all text-ink select-all">
            {enrollment.secret}
          </code>
        </li>
        <li>
          <p className="mb-3 font-bold">2. {auth.mfaEnrollStep2}</p>
          <TotpCodeForm
            autoFocus={false}
            onVerify={(code) => verifyTotpEnrollment({ factorId: enrollment.factorId, code, next })}
          />
        </li>
      </ol>
    </div>
  );
}
