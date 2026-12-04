import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { contentPageSchema, previewPathFor } from '@/lib/admin/content';
import { StaffAuthError } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';

export const dynamic = 'force-dynamic';

const querySchema = z.object({ page: contentPageSchema, locale: z.enum(['en', 'es']) });

/**
 * Enables Draft Mode for a staff member (aal2) and opens the public page. The redirect
 * target comes from the route table, never from the query string (no open redirect).
 * Drafts are then read with the staff session (RLS), see src/lib/content/draft.ts.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    await requireStaff({ role: 'editor', aal: 'aal2' });
  } catch (error) {
    const code = error instanceof StaffAuthError ? error.code : 'forbidden';
    return Response.json({ ok: false, error: code }, { status: code === 'unauthenticated' ? 401 : 403, headers: { 'Cache-Control': 'no-store' } });
  }
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return Response.json({ ok: false, error: 'invalid' }, { status: 400 });

  (await draftMode()).enable();
  const response = NextResponse.redirect(new URL(previewPathFor(parsed.data.page, parsed.data.locale), request.url), 307);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
