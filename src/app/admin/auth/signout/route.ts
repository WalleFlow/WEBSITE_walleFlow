import { NextResponse, type NextRequest } from 'next/server';
import { isSameOriginRequest } from '@/lib/security/same-origin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const reasons = new Set(['inactive', 'forbidden']);
const noStore = { 'Cache-Control': 'private, no-store' };

/**
 * Forced sign-out for sessions of deactivated or non-staff accounts (Server Components cannot
 * clear cookies). The guards send those sessions to `/admin/login?reason=…`, which verifies on
 * the server that the session really is revoked and then POSTs here (SA-012). Only POST from
 * this origin is accepted: a cross-site page cannot sign a staff member out. The regular
 * "sign out" buttons use a Server Action.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request.headers)) {
    return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403, headers: noStore });
  }
  let reason: string | null = null;
  try {
    const value = (await request.formData()).get('reason');
    reason = typeof value === 'string' ? value : null;
  } catch {
    reason = null;
  }
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut({ scope: 'local' });
  const url = new URL('/admin/login', request.url);
  if (reason && reasons.has(reason)) url.searchParams.set('error', reason);
  const response = NextResponse.redirect(url, 303);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

function methodNotAllowed(): Response {
  return NextResponse.json(
    { ok: false, error: 'method_not_allowed' },
    { status: 405, headers: { ...noStore, Allow: 'POST' } },
  );
}

export const GET = methodNotAllowed;
export const HEAD = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
