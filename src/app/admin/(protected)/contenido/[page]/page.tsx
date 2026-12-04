import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SectionEditor } from '@/components/admin/content/SectionEditor';
import { PageHeader } from '@/components/admin/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { contentLocales } from '@/content/schema/common';
import { sectionSchemas, type ContentPage } from '@/content/schema/sections';
import { getDefaultSection } from '@/content/defaults/content';
import { contentPageSchema } from '@/lib/admin/content';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { content } = adminMessages;

export const metadata: Metadata = { title: content.title };

export default async function ContentPageEditor({ params }: { params: Promise<{ page: string }> }) {
  const { supabase } = await requireStaffPage();
  const parsed = contentPageSchema.safeParse((await params).page);
  if (!parsed.success) notFound();
  const page: ContentPage = parsed.data;

  const { data } = await supabase.from('content_sections').select('section, locale, status, data, updated_at').eq('page', page);
  const rows = data ?? [];
  const find = (section: string, locale: string, status: string) =>
    rows.find((r) => r.section === section && r.locale === locale && r.status === status);

  const pageLabels: Record<string, string> = content.pages;
  const sectionLabels: Record<string, string> = content.sections;
  const hasMockup = Object.hasOwn(sectionSchemas[page], 'mockup');

  return (
    <>
      <PageHeader
        back={{ href: '/admin/contenido', label: content.back }}
        title={pageLabels[page] ?? page}
        description={content.previewHint}
        actions={
          <form method="post" action="/api/admin/preview/exit">
            <Button type="submit" variant="ghost" size="sm">
              {content.exitPreview}
            </Button>
          </form>
        }
      />
      {hasMockup ? (
        <Alert tone="info" className="mb-5">
          {content.noteSample}
        </Alert>
      ) : null}
      {Object.keys(sectionSchemas[page]).length > 2 ? (
        <nav aria-label={content.jumpTo} className="mb-5 flex flex-wrap items-center gap-2 text-[0.8125rem]">
          <span className="font-bold text-muted">{content.jumpTo}:</span>
          {Object.keys(sectionSchemas[page]).map((section) => (
            <a key={section} href={`#seccion-${section}`} className="rounded-full border border-forest/15 bg-white px-3 py-1 font-bold text-forest hover:border-forest/40">
              {sectionLabels[section] ?? section}
            </a>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-col gap-6">
        {Object.keys(sectionSchemas[page]).map((section) => {
          const initial: Record<string, unknown> = {};
          const published: Record<string, unknown> = {};
          let state: 'published' | 'draft' | 'default' = 'default';
          for (const locale of contentLocales) {
            const draft = find(section, locale, 'draft');
            const pub = find(section, locale, 'published');
            published[locale] = pub?.data ?? null;
            initial[locale] = draft?.data ?? pub?.data ?? getDefaultSection(page, section as never, locale);
            if (draft && JSON.stringify(draft.data) !== JSON.stringify(pub?.data)) state = 'draft';
            else if (pub && state === 'default') state = 'published';
          }
          return (
            <SectionEditor
              key={section}
              page={page}
              section={section}
              title={sectionLabels[section] ?? section}
              initial={initial}
              state={state}
              previewEn={`/api/admin/preview?page=${page}&locale=en`}
              previewEs={`/api/admin/preview?page=${page}&locale=es`}
            />
          );
        })}
      </div>
    </>
  );
}
