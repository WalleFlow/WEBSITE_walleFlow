'use server';

import { z } from 'zod';
import { runStaffAction } from '@/lib/admin/action';
import { logAudit } from '@/lib/admin/audit';
import { allPublicTags, expireTags } from '@/lib/admin/revalidate';

/** "Revalidar todo": expires every public cache tag. Admin only. */
export async function revalidateAll(input: unknown) {
  return runStaffAction({ role: 'admin' }, z.object({}).strict(), input ?? {}, async ({ userId }) => {
    const tags = allPublicTags();
    expireTags(tags);
    await logAudit(userId, 'revalidate_all', 'site', null, { tags: tags.length });
    return { count: tags.length };
  });
}
