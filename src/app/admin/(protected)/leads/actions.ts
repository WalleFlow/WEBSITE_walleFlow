'use server';

import { assertDb, runStaffAction } from '@/lib/admin/action';
import { leadIdSchema, leadNoteSchema, leadStatusSchema } from '@/lib/admin/leads';

/** Changes status and assignee (editor). The audit trigger logs only these two columns. */
export async function updateLead(input: unknown) {
  return runStaffAction({ role: 'editor' }, leadStatusSchema, input, async ({ supabase }, data) => {
    const { error } = await supabase
      .from('leads')
      .update({ status: data.status, assigned_to: data.assignedTo })
      .eq('id', data.id);
    assertDb(error, 'updateLead');
  });
}

/** Adds a note authored by the caller (RLS: author must be auth.uid()). */
export async function addLeadNote(input: unknown) {
  return runStaffAction({ role: 'editor' }, leadNoteSchema, input, async ({ supabase, userId }, data) => {
    const { error } = await supabase.from('lead_notes').insert({ lead_id: data.leadId, body: data.body, author: userId });
    assertDb(error, 'addLeadNote');
  });
}

/** Deletes a lead and its notes (admin only, confirmed in the UI). */
export async function deleteLead(input: unknown) {
  return runStaffAction({ role: 'admin' }, leadIdSchema, input, async ({ supabase }, data) => {
    const { error, count } = await supabase.from('leads').delete({ count: 'exact' }).eq('id', data.id);
    assertDb(error, 'deleteLead');
    if (!count) throw new Error('not_deleted');
  });
}
