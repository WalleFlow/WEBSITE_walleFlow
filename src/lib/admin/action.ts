import 'server-only';
import type { z } from 'zod';
import { StaffAuthError, type StaffErrorCode, type StaffRequirement } from '@/lib/auth/roles';
import { requireStaff, type StaffContext } from '@/lib/auth/staff';

export type ActionErrorCode = StaffErrorCode | 'invalid' | 'db_error' | 'conflict' | 'in_use' | 'self';

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: ActionErrorCode; fields?: Record<string, string> };

export class ActionError extends Error {
  readonly code: ActionErrorCode;
  constructor(code: ActionErrorCode) {
    super(code);
    this.code = code;
  }
}

/**
 * Body of every admin Server Action:
 * 1. `requireStaff` (session + active profile + role + aal2) — before anything else;
 * 2. zod validation of the untrusted input;
 * 3. the handler, which uses `ctx.supabase` (user session → RLS + audit triggers).
 * Errors are mapped to generic codes; details go to the server log without personal data.
 */
export async function runStaffAction<S extends z.ZodType, T>(
  requirement: StaffRequirement,
  schema: S,
  input: unknown,
  handler: (ctx: StaffContext, data: z.infer<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  let ctx: StaffContext;
  try {
    ctx = await requireStaff({ aal: 'aal2', ...requirement });
  } catch (error) {
    if (error instanceof StaffAuthError) return { ok: false, error: error.code };
    throw error;
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.');
      if (!(key in fields)) fields[key] = issue.code;
    }
    return { ok: false, error: 'invalid', fields };
  }

  try {
    return { ok: true, data: await handler(ctx, parsed.data) };
  } catch (error) {
    if (error instanceof ActionError) return { ok: false, error: error.code };
    if (error instanceof StaffAuthError) return { ok: false, error: error.code };
    console.error('[admin] action failed', {
      name: error instanceof Error ? error.name : 'unknown',
    });
    return { ok: false, error: 'db_error' };
  }
}

/** Throws a generic DB error (logging only the PostgREST code) when `error` is set. */
export function assertDb(error: { code?: string } | null, context: string): void {
  if (!error) return;
  console.error(`[admin] ${context}: database error`, { code: error.code });
  if (error.code === '23505') throw new ActionError('conflict');
  if (error.code === '42501') throw new ActionError('forbidden');
  throw new ActionError('db_error');
}
