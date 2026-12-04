import 'server-only';
import type { Json } from '@/lib/supabase/database.types';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Audit entries for actions that do not touch an audited table (Auth API operations
 * such as invitations, bans or MFA resets). Table mutations are logged by triggers.
 * Never include personal data beyond the target id and the staff email.
 */
export async function logAudit(actor: string, action: string, entity: string, entityId: string | null, diff: Json | null = null): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;
  const { error } = await admin.from('audit_log').insert({ actor, action, entity, entity_id: entityId, diff });
  if (error) console.error('[admin] audit insert failed', { code: error.code });
}
