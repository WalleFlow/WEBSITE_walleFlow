import 'server-only';
import { defaultSiteSettings } from '@/content/defaults/settings';
import { privateSettingsSchema, siteSettingsSchema, type PrivateSettingsData, type SiteSettingsData } from '@/content/schema/settings';
import type { SessionClient } from '@/lib/auth/staff';

/** Current public settings, or the defaults when the row is missing/invalid. */
export async function loadSiteSettings(supabase: SessionClient): Promise<{ data: SiteSettingsData; fallback: boolean }> {
  const { data } = await supabase.from('site_settings').select('data').eq('id', 1).maybeSingle();
  const parsed = siteSettingsSchema.safeParse(data?.data);
  return parsed.success ? { data: parsed.data, fallback: false } : { data: defaultSiteSettings, fallback: true };
}

export async function loadPrivateSettings(supabase: SessionClient): Promise<PrivateSettingsData> {
  const { data } = await supabase.from('private_settings').select('data').eq('id', 1).maybeSingle();
  const parsed = privateSettingsSchema.safeParse(data?.data);
  return parsed.success ? parsed.data : { leadRecipients: [] };
}
