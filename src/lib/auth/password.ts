import { z } from 'zod';

/** Password policy for set/reset (docs/04): at least 12 characters; bcrypt caps at 72 bytes. */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 72;

export const newPasswordSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
    confirm: z.string().max(PASSWORD_MAX),
  })
  .refine((value) => value.password === value.confirm, { path: ['confirm'], message: 'mismatch' });
export type NewPasswordInput = z.infer<typeof newPasswordSchema>;

export const loginSchema = z.object({
  email: z.email().max(320),
  password: z.string().min(1).max(PASSWORD_MAX),
  captchaToken: z.string().max(4096).optional(),
  next: z.string().max(300).optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const recoverySchema = z.object({
  email: z.email().max(320),
  captchaToken: z.string().max(4096).optional(),
});

export const totpCodeSchema = z.object({
  code: z.string().regex(/^\d{6}$/),
});

/** Only same-site admin paths are accepted as post-login destinations. */
export function safeAdminNext(next: string | null | undefined): string {
  if (!next) return '/admin';
  if (!/^\/admin(\/[A-Za-z0-9\-/_]*)?(\?[A-Za-z0-9=&_-]*)?$/.test(next)) return '/admin';
  if (next.includes('//')) return '/admin';
  return next;
}
