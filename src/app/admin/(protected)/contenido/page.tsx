import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { contentPages, sectionSchemas } from '@/content/schema/sections';
import { adminMessages, fmt } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { content } = adminMessages;

export const metadata: Metadata = { title: content.title };

export default async function ContentIndexPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase.from('content_sections').select('page, section, locale, status, data');

  // A draft is "pending" when it differs from the published row of the same locale.
  const published = new Map<string, string>();
  for (const row of data ?? []) if (row.status === 'published') published.set(`${row.page}|${row.section}|${row.locale}`, JSON.stringify(row.data));
  const pending = new Map<string, Set<string>>();
  for (const row of data ?? []) {
    if (row.status !== 'draft') continue;
    if (published.get(`${row.page}|${row.section}|${row.locale}`) === JSON.stringify(row.data)) continue;
    const set = pending.get(row.page) ?? new Set<string>();
    set.add(row.section);
    pending.set(row.page, set);
  }
  const pageLabels: Record<string, string> = content.pages;

  return (
    <>
      <PageHeader title={content.title} description={content.description} />
      <Card>
        <ul className="divide-y divide-forest/[0.07]">
          {contentPages.map((page) => {
            const count = Object.keys(sectionSchemas[page]).length;
            const drafts = pending.get(page)?.size ?? 0;
            return (
              <li key={page}>
                <Link href={`/admin/contenido/${page}`} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-cream/50">
                  <span>
                    <span className="block font-bold text-ink">{pageLabels[page] ?? page}</span>
                    <span className="text-[0.8125rem] text-muted">{fmt(content.sectionsCount, { count })}</span>
                  </span>
                  {drafts > 0 ? <Badge tone="gold">{fmt(content.pendingDrafts, { count: drafts })}</Badge> : <Badge tone="muted">{content.allPublished}</Badge>}
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
