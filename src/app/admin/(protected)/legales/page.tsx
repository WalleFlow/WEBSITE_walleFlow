import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { Card } from '@/components/ui/Card';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { legalDocKeys } from '@/content/schema/legal';
import { adminMessages, fmt, formatDate } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { legal } = adminMessages;

export const metadata: Metadata = { title: legal.title };

export default async function LegalPage() {
  const { supabase } = await requireStaffPage({ role: 'admin' });
  const { data } = await supabase.from('legal_documents').select('doc_key, locale, version, effective_date').eq('is_current', true);
  const current = (doc: string, locale: string) => data?.find((r) => r.doc_key === doc && r.locale === locale);
  const docs: Record<string, string> = legal.docs;

  return (
    <>
      <PageHeader title={legal.title} description={legal.description} />
      <Card>
        <Table>
          <THead>
            <tr>
              <Th>{legal.columns.doc}</Th>
              <Th>{legal.columns.en}</Th>
              <Th>{legal.columns.es}</Th>
            </tr>
          </THead>
          <TBody>
            {legalDocKeys.map((doc) => (
              <Tr key={doc}>
                <Td>
                  <Link href={`/admin/legales/${doc}`} className="font-bold text-forest hover:underline">
                    {docs[doc] ?? doc}
                  </Link>
                </Td>
                {(['en', 'es'] as const).map((locale) => {
                  const row = current(doc, locale);
                  return (
                    <Td key={locale} className="text-muted">
                      {row ? fmt(legal.versionDate, { version: row.version, date: formatDate(row.effective_date) }) : legal.none}
                    </Td>
                  );
                })}
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
