'use server';

import { assertDb, runStaffAction } from '@/lib/admin/action';
import { legalPublishSchema } from '@/lib/admin/legal';
import { expireTags } from '@/lib/admin/revalidate';
import { cacheTags } from '@/lib/content/tags';

/** Publishes a new version (retires the current one atomically). Admin only. */
export async function publishLegalVersion(input: unknown) {
  return runStaffAction({ role: 'admin' }, legalPublishSchema, input, async ({ supabase }, data) => {
    const { error } = await supabase.rpc('publish_legal_document', {
      p_doc_key: data.docKey,
      p_locale: data.locale,
      p_version: data.version,
      p_effective_date: data.effectiveDate,
      p_body_md: data.bodyMd,
    });
    assertDb(error, 'publishLegalVersion');
    expireTags([cacheTags.legal(data.docKey, data.locale)]);
  });
}
