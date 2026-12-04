import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

/** Leaves Draft Mode (POST from a form; harmless, so no session is required). */
export async function POST(request: NextRequest): Promise<Response> {
  (await draftMode()).disable();
  const response = NextResponse.redirect(new URL('/admin/contenido', request.url), 303);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
