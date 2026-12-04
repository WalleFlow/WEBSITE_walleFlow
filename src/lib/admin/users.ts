import { z } from 'zod';
import { staffRoleSchema } from '@/lib/auth/roles';

export const inviteSchema = z.object({
  email: z.email().max(320).transform((e) => e.toLowerCase()),
  fullName: z.string().trim().max(200),
  role: staffRoleSchema,
});
export type InviteInput = z.input<typeof inviteSchema>;
export const userRoleSchema = z.object({ id: z.uuid(), role: staffRoleSchema });
export const userActiveSchema = z.object({ id: z.uuid(), active: z.boolean() });
export const userIdSchema = z.object({ id: z.uuid() });
