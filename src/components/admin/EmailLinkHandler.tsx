'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { adminMessages } from '@/lib/admin/messages';
import { completeEmailLink } from '@/lib/auth/actions';
import { authErrorText } from './LoginForm';

const { auth } = adminMessages;

/**
 * Lands invitation / recovery links that carry tokens in the URL fragment (default
 * Supabase templates) or a PKCE `code`. The values are handed to a Server Action, which
 * stores the session in httpOnly cookies; the fragment is wiped from the address bar.
 */
export function EmailLinkHandler() {
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    window.history.replaceState(null, '', window.location.pathname);

    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    const code = query.get('code');
    const tokenHash = query.get('token_hash');
    const type = query.get('type');
    const payload = accessToken && refreshToken
      ? { kind: 'tokens', accessToken, refreshToken }
      : code
        ? { kind: 'code', code }
        : tokenHash && type
          ? { kind: 'token_hash', tokenHash, type }
          : null;
    const pending = payload ? completeEmailLink(payload) : Promise.resolve({ ok: false as const, error: null });
    pending.then((result) => {
      if (result.ok) window.location.replace(result.redirectTo);
      else setError(result.error ? authErrorText(result.error) : auth.linkInvalid);
    });
  }, []);

  if (error) {
    return (
      <Alert tone="warning" live>
        {error}
      </Alert>
    );
  }
  return <p role="status" className="text-[0.9375rem] text-muted">{auth.callbackWorking}</p>;
}
