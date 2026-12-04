import type { Metadata } from 'next';
import { SettingsForm } from '@/components/admin/settings/SettingsForm';
import { PageHeader } from '@/components/admin/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { adminMessages } from '@/lib/admin/messages';
import { loadPrivateSettings, loadSiteSettings } from '@/lib/admin/settings';
import { generalSettingsSchema } from '@/lib/admin/settings-forms';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { settings } = adminMessages;

export const metadata: Metadata = { title: settings.title };

export default async function SettingsPage() {
  const { supabase } = await requireStaffPage({ role: 'admin' });
  const [site, privateSettings] = await Promise.all([loadSiteSettings(supabase), loadPrivateSettings(supabase)]);
  // zod objects strip unknown keys: this keeps everything but measurement.
  const general = generalSettingsSchema.parse(site.data);
  return (
    <>
      <PageHeader title={settings.title} description={settings.description} />
      {site.fallback ? (
        <Alert tone="warning" className="mb-5">
          {settings.fallbackNotice}
        </Alert>
      ) : null}
      <SettingsForm initial={{ ...general, private: privateSettings }} />
    </>
  );
}
