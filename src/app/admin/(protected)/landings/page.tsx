import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { landings, common, fields } = adminMessages;

export const metadata: Metadata = { title: landings.title };

export default async function LandingsPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase.from('landing_pages').select('translation_key, locale, slug, internal_name, vertical, is_published, noindex').order('internal_name');
  const groups = new Map<string, NonNullable<typeof data>>();
  for (const row of data ?? []) groups.set(row.translation_key, [...(groups.get(row.translation_key) ?? []), row]);
  const routeLabels: Record<string, string> = fields.routes;

  return (
    <>
      <PageHeader
        title={landings.title}
        description={landings.description}
        actions={
          <Link href="/admin/landings/nueva" className={buttonClasses('primary')}>
            <Plus aria-hidden className="size-4" />
            {landings.new}
          </Link>
        }
      />
      <Card>
        {groups.size === 0 ? (
          <p className="px-5 py-10 text-center text-muted">{landings.empty}</p>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>{landings.columns.name}</Th>
                <Th>{landings.columns.slugs}</Th>
                <Th>{landings.columns.vertical}</Th>
                <Th>{landings.columns.status}</Th>
              </tr>
            </THead>
            <TBody>
              {[...groups.entries()].map(([key, rows]) => {
                const first = rows[0];
                const published = rows.every((r) => r.is_published);
                return (
                  <Tr key={key}>
                    <Td>
                      <Link href={`/admin/landings/${key}`} className="font-bold text-forest hover:underline">
                        {first?.internal_name}
                      </Link>
                    </Td>
                    <Td>
                      {rows.map((r) => (
                        <code key={r.locale} className="block text-[0.8125rem]">
                          {r.locale === 'en' ? `/lp/${r.slug}` : `/es/lp/${r.slug}`}
                        </code>
                      ))}
                    </Td>
                    <Td>{first?.vertical ? (routeLabels[first.vertical] ?? first.vertical) : common.none}</Td>
                    <Td className="space-x-1.5">
                      <Badge tone={published ? 'teal' : 'muted'}>{published ? common.published : common.unpublished}</Badge>
                      {first?.noindex ? <Badge tone="muted">{landings.noindexBadge}</Badge> : null}
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  );
}
