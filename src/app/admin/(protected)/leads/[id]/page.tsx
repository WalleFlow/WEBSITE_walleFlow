import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { LeadDeleteButton } from '@/components/admin/leads/LeadDeleteButton';
import { LeadNotes } from '@/components/admin/leads/LeadNotes';
import { LeadStatusForm } from '@/components/admin/leads/LeadStatusForm';
import { LeadStatusBadge } from '@/components/admin/LeadStatusBadge';
import { PageHeader } from '@/components/admin/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { adminMessages, fmt, formatDateTime } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { leads, common } = adminMessages;

export const metadata: Metadata = { title: leads.title };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(120px,38%)_1fr] gap-3 py-2 text-[0.875rem]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children ?? <span className="text-muted">{common.none}</span>}</dd>
    </div>
  );
}

const attributionKeys = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'fbc',
  'fbp',
  'ttclid',
  'li_fat_id',
] as const;

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaffPage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: lead }, { data: notes }, { data: staffList }] = await Promise.all([
    staff.supabase.from('leads').select('*').eq('id', id).maybeSingle(),
    staff.supabase.from('lead_notes').select('id, body, created_at, author').eq('lead_id', id).order('created_at', { ascending: false }),
    staff.supabase.from('profiles').select('id, email, full_name, is_active').order('email'),
  ]);
  if (!lead) notFound();

  const people = new Map((staffList ?? []).map((p) => [p.id, p.full_name || p.email]));
  const typeLabels: Record<string, string> = leads.businessType;
  const volumeLabels: Record<string, string> = leads.volume;
  const yesNo = (value: boolean) => (value ? common.yes : common.no);

  return (
    <>
      <PageHeader
        back={{ href: '/admin/leads', label: leads.detail.back }}
        title={lead.name}
        description={`${lead.company} · ${formatDateTime(lead.created_at)}`}
        actions={
          <>
            <LeadStatusBadge status={lead.status} />
            {staff.role === 'admin' ? <LeadDeleteButton id={lead.id} /> : null}
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader title={leads.detail.contact} />
            <CardBody>
              <dl className="divide-y divide-forest/[0.07]">
                <Row label={leads.fields.name}>{lead.name}</Row>
                <Row label={leads.fields.email}>
                  <a className="font-bold text-forest hover:underline" href={`mailto:${lead.email}`}>
                    {lead.email}
                  </a>
                </Row>
                <Row label={leads.fields.phone}>{lead.phone}</Row>
                <Row label={leads.fields.company}>{lead.company}</Row>
                <Row label={leads.fields.businessType}>
                  {lead.business_type_detail
                    ? fmt(leads.detail.typeWithDetail, {
                        type: typeLabels[lead.business_type] ?? lead.business_type,
                        detail: lead.business_type_detail,
                      })
                    : (typeLabels[lead.business_type] ?? lead.business_type)}
                </Row>
                <Row label={leads.fields.volume}>{volumeLabels[lead.monthly_volume] ?? lead.monthly_volume}</Row>
                <Row label={leads.fields.locale}>{leads.locales[lead.locale as 'en' | 'es'] ?? lead.locale}</Row>
                <Row label={leads.fields.createdAt}>{formatDateTime(lead.created_at)}</Row>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={leads.detail.message} />
            <CardBody>
              {lead.message ? (
                <p className="text-[0.9375rem] whitespace-pre-wrap">{lead.message}</p>
              ) : (
                <p className="text-muted">{leads.detail.noMessage}</p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={leads.detail.attribution} />
            <CardBody>
              <dl className="divide-y divide-forest/[0.07]">
                <Row label={leads.fields.sourcePath}>{lead.source_path}</Row>
                <Row label={leads.fields.landingSlug}>{lead.landing_slug}</Row>
                <Row label={leads.fields.referrer}>{lead.referrer}</Row>
                {attributionKeys.map((key) => (
                  <Row key={key} label={key}>
                    {lead[key] ? <code className="text-[0.8125rem]">{lead[key]}</code> : null}
                  </Row>
                ))}
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={leads.detail.consent} />
            <CardBody>
              <dl className="divide-y divide-forest/[0.07]">
                <Row label={leads.fields.consentPrivacy}>{yesNo(lead.consent_privacy)}</Row>
                <Row label={leads.fields.consentMarketing}>{yesNo(lead.consent_marketing)}</Row>
                <Row label={leads.fields.consentState}>
                  {lead.consent_state ? <code className="text-[0.8125rem] break-all">{JSON.stringify(lead.consent_state)}</code> : null}
                </Row>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={leads.detail.technical} />
            <CardBody>
              <dl className="divide-y divide-forest/[0.07]">
                <Row label={leads.fields.userAgent}>{lead.user_agent}</Row>
                <Row label={leads.fields.ipHash}>{lead.ip_hash ? <code className="text-[0.75rem] break-all">{lead.ip_hash}</code> : null}</Row>
                <Row label={leads.fields.eventId}>{lead.event_id}</Row>
              </dl>
            </CardBody>
          </Card>
        </div>
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title={leads.detail.statusTitle} />
            <CardBody>
              <LeadStatusForm
                id={lead.id}
                status={lead.status}
                assignedTo={lead.assigned_to}
                staff={(staffList ?? []).filter((p) => p.is_active || p.id === lead.assigned_to).map((p) => ({ id: p.id, label: p.full_name || p.email }))}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={leads.detail.notes} />
            <CardBody>
              <LeadNotes
                leadId={lead.id}
                notes={(notes ?? []).map((n) => ({
                  id: n.id,
                  body: n.body,
                  meta: fmt(leads.detail.noteBy, {
                    author: (n.author && people.get(n.author)) || leads.detail.unknownAuthor,
                    date: formatDateTime(n.created_at),
                  }),
                }))}
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
