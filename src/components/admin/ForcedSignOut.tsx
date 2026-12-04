'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { adminMessages } from '@/lib/admin/messages';

const { auth } = adminMessages;

/**
 * Ends a session the server has already found revoked (inactive or non-staff account) with a
 * same-origin POST to /admin/auth/signout (SA-012). Submits itself on mount; the button is the
 * no-JavaScript fallback.
 */
export function ForcedSignOut({ reason }: { reason: 'inactive' | 'forbidden' }) {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    form.current?.requestSubmit();
  }, []);
  return (
    <form ref={form} method="post" action="/admin/auth/signout" className="flex flex-col gap-4">
      <input type="hidden" name="reason" value={reason} />
      <Button type="submit" className="w-full">
        {auth.signOut}
      </Button>
    </form>
  );
}
