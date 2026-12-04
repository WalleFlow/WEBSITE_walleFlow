'use server';

import { siteSettingsSchema } from '@/content/schema/settings';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { expireTags } from '@/lib/admin/revalidate';
import { trackingSettingsSchema } from '@/lib/admin/settings-forms';
import { loadSiteSettings } from '@/lib/admin/settings';
import { cacheTags } from '@/lib/content/tags';

/** Saves measurement IDs, switches, consent mode and verification codes. Admin only. */
export async function saveTracking(input: unknown) {
  return runStaffAction({ role: 'admin' }, trackingSettingsSchema, input, async ({ supabase, userId }, data) => {
    const current = await loadSiteSettings(supabase);
    const merged = siteSettingsSchema.safeParse({ ...current.data, ...data });
    if (!merged.success) throw new ActionError('invalid');
    const { error, count } = await supabase
      .from('site_settings')
      .update({ data: merged.data as never, updated_by: userId }, { count: 'exact' })
      .eq('id', 1);
    assertDb(error, 'saveTracking');
    if (!count) throw new ActionError('db_error');
    expireTags([cacheTags.settings()]);
  });
}
