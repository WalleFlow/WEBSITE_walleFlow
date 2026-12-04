import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { seoRouteKeys } from '@/content/schema/seo';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { seo } = adminMessages;

export const metadata: Metadata = { title: seo.title };

export default async function SeoPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase.from('seo_pages').select('route_key, locale, title, noindex');
  const rows = data ?? [];
  const routes: Record<string, string> = seo.routes;

  return (
    <>
      <PageHeader
        title={seo.title}
        description={seo.description}
        actions={
          <Link href="/admin/seo/redirecciones" className={buttonClasses('secondary')}>
            {seo.redirects}
          </Link>
        }
      />
      <Card>
        <Table>
          <THead>
            <tr>
              <Th>{seo.columns.page}</Th>
              <Th>{seo.columns.titleEn}</Th>
              <Th>{seo.columns.titleEs}</Th>
              <Th>{seo.columns.index}</Th>
            </tr>
          </THead>
          <TBody>
            {seoRouteKeys.map((route) => {
              const en = rows.find((r) => r.route_key === route && r.locale === 'en');
              const es = rows.find((r) => r.route_key === route && r.locale === 'es');
              const noindex = Boolean(en?.noindex || es?.noindex);
              return (
                <Tr key={route}>
                  <Td>
                    <Link href={`/admin/seo/${route}`} className="font-bold text-forest hover:underline">
                      {routes[route] ?? route}
                    </Link>
                  </Td>
                  <Td>{en?.title ?? <span className="text-muted">{seo.missing}</span>}</Td>
                  <Td>{es?.title ?? <span className="text-muted">{seo.missing}</span>}</Td>
                  <Td>{noindex ? <Badge tone="gold">{seo.noindex}</Badge> : <Badge tone="muted">{seo.indexed}</Badge>}</Td>
                </Tr>
              );
            })}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
