import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const reasons = new Set(['inactive', 'forbidden']);

/**
 * Forced sign-out used by the guards when a session belongs to a deactivated or
 * non-staff account (Server Components cannot clear cookies). Only ends the session of
 * the caller; the regular "sign out" buttons use a Server Action.
 */
export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut({ scope: 'local' });
  const reason = request.nextUrl.searchParams.get('reason');
  const url = new URL('/admin/login', request.url);
  if (reason && reasons.has(reason)) url.searchParams.set('error', reason);
  const response = NextResponse.redirect(url, 303);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
