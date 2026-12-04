'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { adminMessages } from '@/lib/admin/messages';
import { signOut } from '@/lib/auth/actions';
import { cn } from '@/lib/cn';

const { auth } = adminMessages;

export function SignOutButton({ scope = 'local', className }: { scope?: 'local' | 'global'; className?: string }) {
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    const result = await signOut({ scope });
    window.location.assign(result.ok ? result.redirectTo : '/admin/login');
  }
  return (
    <button type="button" onClick={run} disabled={busy} className={cn('inline-flex items-center gap-2 text-left', className)}>
      {scope === 'local' ? <LogOut aria-hidden className="size-4 shrink-0" /> : null}
      <span>{busy ? auth.signingOut : scope === 'local' ? auth.signOut : auth.signOutEverywhere}</span>
    </button>
  );
}
