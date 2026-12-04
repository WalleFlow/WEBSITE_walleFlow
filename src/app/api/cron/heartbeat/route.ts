import { handleHeartbeat, methodNotAllowed } from '@/lib/security/heartbeat';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Called daily by Vercel Cron with `Authorization: Bearer ${CRON_SECRET}`. */
export function GET(request: Request): Promise<Response> {
  return handleHeartbeat(request);
}

export function POST(): Response {
  return methodNotAllowed();
}
export function PUT(): Response {
  return methodNotAllowed();
}
export function PATCH(): Response {
  return methodNotAllowed();
}
export function DELETE(): Response {
  return methodNotAllowed();
}
