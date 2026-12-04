import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LegalEditor } from '@/components/admin/legal/LegalEditor';
import { MarkdownPreview } from '@/components/admin/MarkdownPreview';
import { PageHeader } from '@/components/admin/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { readDefaultLegalMarkdown } from '@/content/defaults/legal';
import { legalDocKeySchema } from '@/content/schema/legal';
import { nextVersion } from '@/lib/admin/legal';
import { adminMessages, fmt, formatDate, formatDateTime } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { legal, common } = adminMessages;

export const metadata: Metadata = { title: legal.title };

export default async function LegalDocPage({
  params,
  searchParams,
}: {
  params: Promise<{ doc: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase } = await requireStaffPage({ role: 'admin' });
  const parsed = legalDocKeySchema.safeParse((await params).doc);
  if (!parsed.success) notFound();
  const doc = parsed.data;
  const locale = (await searchParams).idioma === 'es' ? 'es' : 'en';
  const other = locale === 'en' ? 'es' : 'en';
  const language = (l: string) => (l === 'en' ? common.english : common.spanish);

  const { data } = await supabase
    .from('legal_documents')
    .select('id, version, effective_date, body_md, is_current, created_at')
    .eq('doc_key', doc)
    .eq('locale', locale)
    .order('created_at', { ascending: false });
  const versions = data ?? [];
  const current = versions.find((v) => v.is_current);
  const body = current?.body_md ?? (await readDefaultLegalMarkdown(doc, locale));
  const docs: Record<string, string> = legal.docs;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader
        back={{ href: '/admin/legales', label: legal.back }}
        title={docs[doc] ?? doc}
        description={fmt(legal.editing, { language: language(locale) })}
        actions={
          <Link href={`/admin/legales/${doc}?idioma=${other}`} className={buttonClasses('secondary')}>
            {fmt(legal.switchTo, { language: language(other) })}
          </Link>
        }
      />
      <div className="flex flex-col gap-5">
        <LegalEditor
          key={`${doc}-${locale}`}
          docKey={doc}
          locale={locale}
          currentVersion={current?.version ?? null}
          initial={{ docKey: doc, locale, version: nextVersion(current?.version), effectiveDate: today, bodyMd: body }}
        />
        <Card>
          <CardHeader title={legal.history} />
          <CardBody>
            {versions.length === 0 ? (
              <p className="text-muted">{legal.none}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {versions.map((v) => (
                  <li key={v.id} className="rounded-[10px] border border-forest/10">
                    <details>
                      <summary className="flex cursor-pointer flex-wrap items-center gap-2.5 px-3.5 py-2.5 text-[0.875rem]">
                        <span className="font-bold">{fmt(legal.versionDate, { version: v.version, date: formatDate(v.effective_date) })}</span>
                        {v.is_current ? <Badge tone="teal">{legal.current}</Badge> : null}
                        <span className="ml-auto text-[0.8125rem] text-muted">{formatDateTime(v.created_at)}</span>
                      </summary>
                      <div className="border-t border-forest/10 px-4 py-3">
                        <MarkdownPreview source={v.body_md} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
