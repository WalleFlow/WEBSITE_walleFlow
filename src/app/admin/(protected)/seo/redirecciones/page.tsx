import type { Metadata } from 'next';
import { RedirectsManager } from '@/components/admin/seo/RedirectsManager';
import { PageHeader } from '@/components/admin/PageHeader';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { seo } = adminMessages;

export const metadata: Metadata = { title: seo.redirectsTitle };

export default async function RedirectsPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase.from('redirects').select('id, source, destination, permanent, is_active').order('source');
  return (
    <>
      <PageHeader back={{ href: '/admin/seo', label: seo.back }} title={seo.redirectsTitle} description={seo.redirectsDescription} />
      <RedirectsManager
        items={(data ?? []).map((r) => ({ id: r.id, source: r.source, destination: r.destination, permanent: r.permanent, isActive: r.is_active }))}
      />
    </>
  );
}
