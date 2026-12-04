import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LeadStatusBadge } from '@/components/admin/LeadStatusBadge';
import { PageHeader } from '@/components/admin/PageHeader';
import { Pagination } from '@/components/admin/Pagination';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import {
  applyLeadFilters,
  businessTypes,
  DIRECT_SOURCE,
  filtersToQuery,
  leadStatuses,
  LEADS_PAGE_SIZE,
  monthlyVolumes,
  parseLeadFilters,
} from '@/lib/admin/leads';
import { adminMessages, fmt, formatDateTime } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { leads, common } = adminMessages;

export const metadata: Metadata = { title: leads.title };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LeadsPage({ searchParams }: { searchParams: SearchParams }) {
  const { supabase } = await requireStaffPage();
  const filters = parseLeadFilters(await searchParams);
  const page = filters.page ?? 1;
  const from = (page - 1) * LEADS_PAGE_SIZE;

  const query = applyLeadFilters(
    supabase
      .from('leads')
      .select('id, created_at, name, email, company, business_type, monthly_volume, utm_source, locale, status', { count: 'exact' }),
    filters,
  );
  const [{ data, count, error }, sourcesResult] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, from + LEADS_PAGE_SIZE - 1),
    supabase.from('leads').select('utm_source').not('utm_source', 'is', null).order('utm_source').limit(1000),
  ]);
  const sources = [...new Set((sourcesResult.data ?? []).map((row) => row.utm_source).filter((s): s is string => Boolean(s)))];
  const rows = data ?? [];
  const typeLabels: Record<string, string> = leads.businessType;
  const volumeLabels: Record<string, string> = leads.volume;
  const exportHref = `/api/admin/leads/export${filtersToQuery({ ...filters, page: undefined })}`;
  const hasFilters = Object.entries(filters).some(([key, value]) => key !== 'page' && value !== undefined);

  return (
    <>
      <PageHeader
        title={leads.title}
        description={leads.description}
        actions={
          <a href={exportHref} className={buttonClasses('secondary')} download>
            <Download aria-hidden className="size-4" />
            {leads.export}
          </a>
        }
      />

      <Card className="mb-5">
        <form method="get" action="/admin/leads" className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 xl:items-end">
          <Field id="f-q" label={leads.filters.q} className="sm:col-span-2 xl:col-span-2">
            <Input id="f-q" name="q" type="search" defaultValue={filters.q ?? ''} placeholder={leads.filters.qPlaceholder} />
          </Field>
          <Field id="f-from" label={leads.filters.from}>
            <Input id="f-from" name="from" type="date" defaultValue={filters.from ?? ''} />
          </Field>
          <Field id="f-to" label={leads.filters.to}>
            <Input id="f-to" name="to" type="date" defaultValue={filters.to ?? ''} />
          </Field>
          <Field id="f-status" label={leads.filters.status}>
            <Select id="f-status" name="status" defaultValue={filters.status ?? ''}>
              <option value="">{common.all}</option>
              {leadStatuses.map((s) => (
                <option key={s} value={s}>
                  {leads.status[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="f-type" label={leads.filters.businessType}>
            <Select id="f-type" name="type" defaultValue={filters.type ?? ''}>
              <option value="">{common.all}</option>
              {businessTypes.map((t) => (
                <option key={t} value={t}>
                  {leads.businessType[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="f-volume" label={leads.filters.volume}>
            <Select id="f-volume" name="volume" defaultValue={filters.volume ?? ''}>
              <option value="">{common.all}</option>
              {monthlyVolumes.map((v) => (
                <option key={v} value={v}>
                  {leads.volume[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="f-source" label={leads.filters.source}>
            <Select id="f-source" name="source" defaultValue={filters.source ?? ''}>
              <option value="">{common.all}</option>
              <option value={DIRECT_SOURCE}>{leads.filters.sourceDirect}</option>
              {sources.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="f-locale" label={leads.filters.locale}>
            <Select id="f-locale" name="locale" defaultValue={filters.locale ?? ''}>
              <option value="">{common.all}</option>
              <option value="en">{leads.locales.en}</option>
              <option value="es">{leads.locales.es}</option>
            </Select>
          </Field>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-8">
            <Button type="submit">{leads.filters.apply}</Button>
            {hasFilters ? (
              <Link href="/admin/leads" className={buttonClasses('ghost')}>
                {common.clearFilters}
              </Link>
            ) : null}
            <span className="ml-auto text-[0.8125rem] text-muted">{fmt(common.results, { count: count ?? 0 })}</span>
          </div>
        </form>
      </Card>

      {error ? <Alert tone="warning">{common.errors.db_error}</Alert> : null}

      <Card>
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-muted">{leads.empty}</p>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>{leads.columns.date}</Th>
                <Th>{leads.columns.name}</Th>
                <Th>{leads.columns.company}</Th>
                <Th>{leads.columns.businessType}</Th>
                <Th>{leads.columns.volume}</Th>
                <Th>{leads.columns.source}</Th>
                <Th>{leads.columns.locale}</Th>
                <Th>{leads.columns.status}</Th>
              </tr>
            </THead>
            <TBody>
              {rows.map((lead) => (
                <Tr key={lead.id}>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(lead.created_at)}</Td>
                  <Td>
                    <Link href={`/admin/leads/${lead.id}`} className="font-bold text-forest hover:underline">
                      {lead.name}
                    </Link>
                    <span className="block text-[0.8125rem] text-muted">{lead.email}</span>
                  </Td>
                  <Td>{lead.company}</Td>
                  <Td>{typeLabels[lead.business_type] ?? lead.business_type}</Td>
                  <Td className="whitespace-nowrap">{volumeLabels[lead.monthly_volume] ?? lead.monthly_volume}</Td>
                  <Td>{lead.utm_source ?? <span className="text-muted">{common.none}</span>}</Td>
                  <Td className="uppercase">{lead.locale}</Td>
                  <Td>
                    <LeadStatusBadge status={lead.status} />
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
        <Pagination
          page={page}
          total={count ?? 0}
          pageSize={LEADS_PAGE_SIZE}
          hrefFor={(p) => `/admin/leads${filtersToQuery(filters, { page: p })}`}
        />
      </Card>
    </>
  );
}
