'use client';

import { verifyTotpChallenge } from '@/lib/auth/actions';
import { TotpCodeForm } from './TotpCodeForm';

export function MfaChallenge({ next }: { next?: string }) {
  return <TotpCodeForm onVerify={(code) => verifyTotpChallenge({ code, next })} />;
}
