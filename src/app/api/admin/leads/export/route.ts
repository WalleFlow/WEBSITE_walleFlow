import type { NextRequest } from 'next/server';
import { toCsv } from '@/lib/admin/csv';
import { applyLeadFilters, LEADS_EXPORT_LIMIT, parseLeadFilters } from '@/lib/admin/leads';
import { adminMessages } from '@/lib/admin/messages';
import { StaffAuthError } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';

export const dynamic = 'force-dynamic';

const noStore = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } as const;

const columns = [
  'created_at',
  'status',
  'name',
  'email',
  'phone',
  'company',
  'business_type',
  'business_type_detail',
  'monthly_volume',
  'message',
  'locale',
  'source_path',
  'landing_slug',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'fbclid',
  'ttclid',
  'li_fat_id',
  'referrer',
  'consent_privacy',
  'consent_marketing',
] as const;

/** CSV export of the leads table with the same URL filters (editor role, aal2). */
export async function GET(request: NextRequest): Promise<Response> {
  let staff;
  try {
    staff = await requireStaff({ role: 'editor', aal: 'aal2' });
  } catch (error) {
    const code = error instanceof StaffAuthError ? error.code : 'forbidden';
    const status = code === 'unauthenticated' || code === 'not_configured' ? 401 : 403;
    return Response.json({ ok: false, error: code }, { status, headers: noStore });
  }

  const filters = parseLeadFilters(request.nextUrl.searchParams);
  const { data, error } = await applyLeadFilters(staff.supabase.from('leads').select(columns.join(', ')), filters)
    .order('created_at', { ascending: false })
    .limit(LEADS_EXPORT_LIMIT);
  if (error) {
    console.error('[admin] leads export failed', { code: error.code });
    return Response.json({ ok: false, error: 'db_error' }, { status: 500, headers: noStore });
  }

  const typeLabels: Record<string, string> = adminMessages.leads.businessType;
  const volumeLabels: Record<string, string> = adminMessages.leads.volume;
  const statusLabels: Record<string, string> = adminMessages.leads.status;
  const rows = (data as unknown as Record<(typeof columns)[number], unknown>[]).map((row) =>
    columns.map((column) => {
      const value = row[column];
      if (column === 'business_type') return typeLabels[String(value)] ?? value;
      if (column === 'monthly_volume') return volumeLabels[String(value)] ?? value;
      if (column === 'status') return statusLabels[String(value)] ?? value;
      return value;
    }),
  );
  const body = toCsv(columns, rows);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    status: 200,
    headers: {
      ...noStore,
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="walle-leads-${day}.csv"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function methodNotAllowed(): Response {
  return Response.json({ ok: false, error: 'method_not_allowed' }, { status: 405, headers: { ...noStore, Allow: 'GET' } });
}
export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
