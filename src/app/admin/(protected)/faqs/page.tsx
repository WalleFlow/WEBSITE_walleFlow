import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { FaqList, type FaqListItem } from '@/components/admin/faqs/FaqList';
import { PageHeader } from '@/components/admin/PageHeader';
import { buttonClasses } from '@/components/ui/Button';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { faqs } = adminMessages;

export const metadata: Metadata = { title: faqs.title };

export default async function FaqsPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase
    .from('faqs')
    .select('translation_key, locale, question, sort, is_published, show_on_home, pages')
    .order('sort', { ascending: true });

  const byKey = new Map<string, FaqListItem>();
  for (const row of data ?? []) {
    const item = byKey.get(row.translation_key) ?? {
      key: row.translation_key,
      sort: row.sort,
      en: null,
      es: null,
      published: true,
      showOnHome: row.show_on_home,
      pages: row.pages,
    };
    if (row.locale === 'en') item.en = row.question;
    if (row.locale === 'es') item.es = row.question;
    item.published = item.published && row.is_published;
    item.sort = Math.min(item.sort, row.sort);
    byKey.set(row.translation_key, item);
  }
  const items = [...byKey.values()].sort((a, b) => a.sort - b.sort);

  return (
    <>
      <PageHeader
        title={faqs.title}
        description={faqs.description}
        actions={
          <Link href="/admin/faqs/nueva" className={buttonClasses('primary')}>
            <Plus aria-hidden className="size-4" />
            {faqs.new}
          </Link>
        }
      />
      <FaqList items={items} />
    </>
  );
}
