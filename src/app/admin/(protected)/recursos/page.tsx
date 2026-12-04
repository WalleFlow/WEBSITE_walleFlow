import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { adminMessages, formatDateTime } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { posts } = adminMessages;

export const metadata: Metadata = { title: posts.title };

export default async function PostsPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase.from('posts').select('translation_key, locale, title, status, published_at, updated_at').order('updated_at', { ascending: false });
  const groups = new Map<string, NonNullable<typeof data>>();
  for (const row of data ?? []) groups.set(row.translation_key, [...(groups.get(row.translation_key) ?? []), row]);
  const statusLabels: Record<string, string> = posts.statuses;

  return (
    <>
      <PageHeader
        title={posts.title}
        description={posts.description}
        actions={
          <Link href="/admin/recursos/nuevo" className={buttonClasses('primary')}>
            <Plus aria-hidden className="size-4" />
            {posts.new}
          </Link>
        }
      />
      <Card>
        {groups.size === 0 ? (
          <p className="px-5 py-10 text-center text-muted">{posts.empty}</p>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>{posts.columns.title}</Th>
                <Th>{posts.columns.languages}</Th>
                <Th>{posts.columns.status}</Th>
                <Th>{posts.columns.date}</Th>
              </tr>
            </THead>
            <TBody>
              {[...groups.entries()].map(([key, rows]) => {
                const main = rows.find((r) => r.locale === 'en') ?? rows[0];
                return (
                  <Tr key={key}>
                    <Td>
                      <Link href={`/admin/recursos/${key}`} className="font-bold text-forest hover:underline">
                        {main?.title}
                      </Link>
                    </Td>
                    <Td className="uppercase">{rows.map((r) => r.locale).sort().join(' · ')}</Td>
                    <Td className="space-x-1.5">
                      {rows.map((r) => (
                        <Badge key={r.locale} tone={r.status === 'published' ? 'teal' : r.status === 'scheduled' ? 'gold' : 'muted'}>
                          {`${r.locale.toUpperCase()} · ${statusLabels[r.status] ?? r.status}`}
                        </Badge>
                      ))}
                    </Td>
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(main?.published_at)}</Td>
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
