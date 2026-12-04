import type { Metadata } from 'next';
import Link from 'next/link';
import { z } from 'zod';
import { PageHeader } from '@/components/admin/PageHeader';
import { Pagination } from '@/components/admin/Pagination';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { adminMessages, formatDateTime } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { audit, common } = adminMessages;

export const metadata: Metadata = { title: audit.title };

const PAGE_SIZE = 50;
const entities = [
  'content_sections',
  'faqs',
  'posts',
  'landing_pages',
  'legal_documents',
  'seo_pages',
  'redirects',
  'media',
  'site_settings',
  'private_settings',
  'profiles',
  'leads',
  'lead_notes',
  'auth.users',
  'site',
] as const;
const filtersSchema = z.object({
  entity: z.enum(entities).optional().catch(undefined),
  action: z.string().regex(/^[a-z_]{1,30}$/).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireStaffPage({ role: 'admin' });
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const filters = filtersSchema.parse({ entity: one(raw.entity), action: one(raw.action), page: one(raw.page) });
  const page = filters.page ?? 1;

  let query = supabase.from('audit_log').select('id, actor, action, entity, entity_id, diff, created_at', { count: 'exact' });
  if (filters.entity) query = query.eq('entity', filters.entity);
  if (filters.action) query = query.eq('action', filters.action);
  const [{ data, count }, { data: profiles }] = await Promise.all([
    query.order('created_at', { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from('profiles').select('id, email, full_name'),
  ]);
  const people = new Map((profiles ?? []).map((p) => [p.id, p.full_name || p.email]));
  const actionLabels: Record<string, string> = audit.actions;
  const query2 = (p: number) => {
    const params = new URLSearchParams();
    if (filters.entity) params.set('entity', filters.entity);
    if (filters.action) params.set('action', filters.action);
    if (p > 1) params.set('page', String(p));
    const s = params.toString();
    return `/admin/auditoria${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <PageHeader title={audit.title} description={audit.description} />
      <Card className="mb-5">
        <form method="get" action="/admin/auditoria" className="flex flex-wrap items-end gap-3 p-4">
          <Field id="a-entity" label={audit.entity} className="w-[220px]">
            <Select id="a-entity" name="entity" defaultValue={filters.entity ?? ''}>
              <option value="">{common.all}</option>
              {entities.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="a-action" label={audit.action} className="w-[200px]">
            <Select id="a-action" name="action" defaultValue={filters.action ?? ''}>
              <option value="">{common.all}</option>
              {Object.entries(audit.actions).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit">{common.filter}</Button>
          {filters.entity || filters.action ? (
            <Link href="/admin/auditoria" className={buttonClasses('ghost')}>
              {common.clearFilters}
            </Link>
          ) : null}
        </form>
      </Card>
      <Card>
        {(data ?? []).length === 0 ? (
          <p className="px-5 py-10 text-center text-muted">{audit.empty}</p>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>{audit.columns.date}</Th>
                <Th>{audit.columns.actor}</Th>
                <Th>{audit.columns.action}</Th>
                <Th>{audit.columns.entity}</Th>
                <Th>{audit.columns.diff}</Th>
              </tr>
            </THead>
            <TBody>
              {(data ?? []).map((row) => (
                <Tr key={row.id}>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(row.created_at)}</Td>
                  <Td>{row.actor ? (people.get(row.actor) ?? audit.unknown) : <span className="text-muted">{audit.system}</span>}</Td>
                  <Td>{actionLabels[row.action] ?? row.action}</Td>
                  <Td>
                    <code className="text-[0.8125rem]">{row.entity}</code>
                    {row.entity_id ? <span className="block max-w-[220px] truncate text-[0.75rem] text-muted">{row.entity_id}</span> : null}
                  </Td>
                  <Td className="max-w-[460px]">
                    {row.diff ? (
                      <details>
                        <summary className="cursor-pointer text-[0.8125rem] font-bold text-forest">{audit.showDiff}</summary>
                        <pre className="mt-2 max-h-[320px] overflow-auto rounded-[8px] bg-cream p-2.5 text-[0.75rem] whitespace-pre-wrap break-all">
                          {JSON.stringify(row.diff, null, 2)}
                        </pre>
                      </details>
                    ) : (
                      <span className="text-muted">{common.none}</span>
                    )}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
        <Pagination page={page} total={count ?? 0} pageSize={PAGE_SIZE} hrefFor={query2} />
      </Card>
    </>
  );
}
