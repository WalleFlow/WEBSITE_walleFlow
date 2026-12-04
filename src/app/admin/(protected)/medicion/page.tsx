import type { Metadata } from 'next';
import { TrackingForm } from '@/components/admin/settings/TrackingForm';
import { PageHeader } from '@/components/admin/PageHeader';
import { adminMessages } from '@/lib/admin/messages';
import { loadSiteSettings } from '@/lib/admin/settings';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { tracking } = adminMessages;

export const metadata: Metadata = { title: tracking.title };

export default async function TrackingPage() {
  const { supabase } = await requireStaffPage({ role: 'admin' });
  const site = await loadSiteSettings(supabase);
  return (
    <>
      <PageHeader title={tracking.title} description={tracking.description} />
      <TrackingForm initial={{ tracking: site.data.tracking, verification: site.data.verification }} />
    </>
  );
}
