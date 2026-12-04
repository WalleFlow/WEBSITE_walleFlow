'use server';

import { siteSettingsSchema } from '@/content/schema/settings';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { expireTags } from '@/lib/admin/revalidate';
import { settingsFormSchema } from '@/lib/admin/settings-forms';
import { loadSiteSettings } from '@/lib/admin/settings';
import { cacheTags } from '@/lib/content/tags';

/** Saves the public settings (except measurement) and the private lead recipients. Admin only. */
export async function saveSettings(input: unknown) {
  return runStaffAction({ role: 'admin' }, settingsFormSchema, input, async ({ supabase, userId }, data) => {
    const { private: privateData, ...general } = data;
    const current = await loadSiteSettings(supabase);
    const merged = siteSettingsSchema.safeParse({ ...current.data, ...general });
    if (!merged.success) throw new ActionError('invalid');

    const { error, count } = await supabase
      .from('site_settings')
      .update({ data: merged.data as never, updated_by: userId }, { count: 'exact' })
      .eq('id', 1);
    assertDb(error, 'saveSettings.public');
    if (!count) throw new ActionError('db_error');

    const { error: privateError } = await supabase
      .from('private_settings')
      .update({ data: privateData as never, updated_by: userId })
      .eq('id', 1);
    assertDb(privateError, 'saveSettings.private');
    expireTags([cacheTags.settings()]);
  });
}
