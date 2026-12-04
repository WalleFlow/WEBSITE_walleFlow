import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LeadStatusBadge } from '@/components/admin/LeadStatusBadge';
import { PageHeader } from '@/components/admin/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { adminMessages, fmt, formatDateTime } from '@/lib/admin/messages';
import { HEARTBEAT_STALE_MS } from '@/lib/admin/system';
import { requireStaffPage } from '@/lib/auth/page-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const { dashboard, leads, common, system } = adminMessages;

export const metadata: Metadata = { title: dashboard.title };

const DAY = 24 * 60 * 60 * 1000;

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <Card>
      <CardHeader title={title} as="h2" />
      <CardBody>
        {rows.length === 0 ? (
          <p className="text-[0.875rem] text-muted">{dashboard.noLeads}</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {rows.map(([label, n]) => (
              <li key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-[0.875rem]">
                <span className="truncate">{label}</span>
                <span className="font-bold tabular-nums">{n}</span>
                <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-mist" aria-hidden>
                  <span className="block h-full rounded-full bg-forest" style={{ width: `${(n / max) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const staff = await requireStaffPage();
  const denied = (await searchParams).acceso === 'denegado';
  // eslint-disable-next-line react-hooks/purity -- request-time page: "now" is the render time
  const now = Date.now();
  const since30 = new Date(now - 30 * DAY).toISOString();
  const since7 = now - 7 * DAY;

  const [recent, latest, unattended] = await Promise.all([
    staff.supabase.from('leads').select('created_at, utm_source, business_type').gte('created_at', since30).limit(5000),
    staff.supabase.from('leads').select('id, name, company, status, created_at').order('created_at', { ascending: false }).limit(6),
    staff.supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
  ]);
  // The heartbeat table is admin-only under RLS; its timestamp is read with the secret key
  // after the staff check (no personal data).
  const admin = createAdminClient();
  const heartbeat = admin ? (await admin.from('heartbeat').select('pinged_at').order('pinged_at', { ascending: false }).limit(1).maybeSingle()).data : null;
  const heartbeatStale = !heartbeat || now - new Date(heartbeat.pinged_at).getTime() > HEARTBEAT_STALE_MS;

  const rows = recent.data ?? [];
  const last7 = rows.filter((r) => new Date(r.created_at).getTime() >= since7).length;
  const count = (key: (r: (typeof rows)[number]) => string) => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  };
  const typeLabels: Record<string, string> = leads.businessType;
  const bySource = count((r) => r.utm_source || dashboard.direct);
  const byVertical = count((r) => typeLabels[r.business_type] ?? r.business_type);

  const stats = [
    { label: dashboard.last7, value: last7 },
    { label: dashboard.last30, value: rows.length },
    { label: dashboard.newLeads, value: unattended.count ?? 0, href: '/admin/leads?status=new' },
  ];

  return (
    <>
      <PageHeader title={fmt(dashboard.greeting, { name: staff.fullName || staff.email })} description={dashboard.description} />
      {denied ? (
        <Alert tone="warning" className="mb-5" live>
          {common.accessDenied}
        </Alert>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => {
          const body = (
            <>
              <p className="text-[0.8125rem] font-bold text-muted">{s.label}</p>
              <p className="mt-1 text-[2rem] leading-none font-black tracking-[-0.02em] text-ink tabular-nums">{s.value}</p>
            </>
          );
          return (
            <Card key={s.label} className="px-5 py-4">
              {s.href ? (
                <Link href={s.href} className="group block">
                  {body}
                  <ArrowUpRight aria-hidden className="float-right -mt-6 size-4 text-sage transition-colors group-hover:text-forest" />
                </Link>
              ) : (
                body
              )}
            </Card>
          );
        })}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Breakdown title={dashboard.bySource} rows={bySource} />
        <Breakdown title={dashboard.byVertical} rows={byVertical} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader
            title={dashboard.latest}
            actions={
              <Link href="/admin/leads" className="text-[0.8125rem] font-bold text-forest hover:underline">
                {dashboard.viewAll}
              </Link>
            }
          />
          {(latest.data ?? []).length === 0 ? (
            <CardBody>
              <p className="text-[0.875rem] text-muted">{dashboard.noLeads}</p>
            </CardBody>
          ) : (
            <ul className="divide-y divide-forest/[0.07]">
              {(latest.data ?? []).map((lead) => (
                <li key={lead.id}>
                  <Link href={`/admin/leads/${lead.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-cream/50">
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-ink">{lead.name}</span>
                      <span className="block truncate text-[0.8125rem] text-muted">
                        {lead.company} · {formatDateTime(lead.created_at)}
                      </span>
                    </span>
                    <LeadStatusBadge status={lead.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title={dashboard.heartbeat} actions={<Badge tone={heartbeatStale ? 'gold' : 'teal'}>{heartbeatStale ? common.pending : system.heartbeatOk}</Badge>} />
            <CardBody>
              <p className="text-[0.875rem] text-muted">{heartbeat ? formatDateTime(heartbeat.pinged_at) : system.heartbeatNever}</p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={dashboard.quickLinks} />
            <ul className="flex flex-col py-1.5">
              {[
                ['/admin/leads?status=new', dashboard.links.leads],
                ['/admin/contenido', dashboard.links.content],
                ['/admin/faqs', dashboard.links.faqs],
                ['/admin/medios', dashboard.links.media],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href!} className="flex items-center justify-between px-5 py-2 text-[0.875rem] font-bold text-forest hover:bg-cream/50">
                    {label}
                    <ArrowUpRight aria-hidden className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
