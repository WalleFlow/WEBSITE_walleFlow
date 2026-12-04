import { CircleCheck, CircleDashed } from 'lucide-react';
import type { Metadata } from 'next';
import { RevalidateAllButton } from '@/components/admin/RevalidateAllButton';
import { PageHeader } from '@/components/admin/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { adminMessages, fmt, formatDateTime } from '@/lib/admin/messages';
import { deploymentInfo, HEARTBEAT_STALE_MS, integrationStatus, type IntegrationKey } from '@/lib/admin/system';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { system, common } = adminMessages;

export const metadata: Metadata = { title: system.title };

export default async function SystemPage() {
  const { supabase } = await requireStaffPage({ role: 'admin' });
  const { data: last } = await supabase.from('heartbeat').select('pinged_at, source').order('pinged_at', { ascending: false }).limit(1).maybeSingle();
  // eslint-disable-next-line react-hooks/purity -- request-time page: "now" is the render time
  const stale = !last || Date.now() - new Date(last.pinged_at).getTime() > HEARTBEAT_STALE_MS;
  const status = integrationStatus();
  const deploy = deploymentInfo();
  const items: Record<string, string> = system.items;

  return (
    <>
      <PageHeader title={system.title} description={system.description} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={system.heartbeat} description={system.heartbeatHint} actions={<Badge tone={stale ? 'gold' : 'teal'}>{stale ? common.pending : system.heartbeatOk}</Badge>} />
          <CardBody className="flex flex-col gap-3">
            <p className="text-[0.9375rem]">{last ? fmt(system.heartbeatLast, { date: formatDateTime(last.pinged_at), source: last.source }) : system.heartbeatNever}</p>
            {stale ? <Alert tone="warning">{system.heartbeatStale}</Alert> : null}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={system.version} />
          <CardBody>
            <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-[0.9375rem]">
              <dt className="text-muted">{system.environment}</dt>
              <dd>{deploy.env ?? system.local}</dd>
              <dt className="text-muted">{system.commit}</dt>
              <dd>{deploy.commit ? <code>{deploy.commit}</code> : common.none}</dd>
            </dl>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={system.integrations} />
          <CardBody>
            <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {(Object.keys(status) as IntegrationKey[]).map((key) => (
                <li key={key} className="flex items-center justify-between gap-3 border-b border-forest/[0.07] py-2.5 text-[0.9375rem]">
                  <span className="flex items-center gap-2">
                    {status[key] ? <CircleCheck aria-hidden className="size-4 text-teal" /> : <CircleDashed aria-hidden className="size-4 text-gold" />}
                    {items[key] ?? key}
                  </span>
                  <Badge tone={status[key] ? 'teal' : 'gold'}>{status[key] ? common.configured : common.pending}</Badge>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={system.revalidate} description={system.revalidateHint} />
          <CardBody>
            <RevalidateAllButton />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
