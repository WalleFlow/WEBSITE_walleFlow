import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FaqForm } from '@/components/admin/faqs/FaqForm';
import { PageHeader } from '@/components/admin/PageHeader';
import type { FaqPage } from '@/content/schema/faq';
import { translationKeySchema } from '@/lib/admin/faqs';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { faqs } = adminMessages;

export const metadata: Metadata = { title: faqs.editTitle };

export default async function FaqEditPage({ params }: { params: Promise<{ key: string }> }) {
  const { supabase } = await requireStaffPage();
  const { key } = await params;

  if (key === 'nueva') {
    return (
      <>
        <PageHeader back={{ href: '/admin/faqs', label: faqs.back }} title={faqs.newTitle} />
        <FaqForm
          initial={{ translationKey: null, en: { question: '', answer: '' }, es: { question: '', answer: '' }, isPublished: false, showOnHome: false, pages: [] }}
        />
      </>
    );
  }
  if (!translationKeySchema.safeParse(key).success) notFound();

  const { data } = await supabase.from('faqs').select('locale, question, answer_md, is_published, show_on_home, pages').eq('translation_key', key);
  if (!data || data.length === 0) notFound();
  const en = data.find((r) => r.locale === 'en');
  const es = data.find((r) => r.locale === 'es');
  const base = en ?? es;

  return (
    <>
      <PageHeader back={{ href: '/admin/faqs', label: faqs.back }} title={en?.question ?? es?.question ?? faqs.editTitle} />
      <FaqForm
        initial={{
          translationKey: key,
          en: { question: en?.question ?? '', answer: en?.answer_md ?? '' },
          es: { question: es?.question ?? '', answer: es?.answer_md ?? '' },
          isPublished: data.every((r) => r.is_published),
          showOnHome: base?.show_on_home ?? false,
          pages: (base?.pages ?? []) as FaqPage[],
        }}
      />
    </>
  );
}
