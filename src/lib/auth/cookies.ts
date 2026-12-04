/**
 * Options for the Supabase session cookies of the admin (docs/06): httpOnly, secure in
 * production, SameSite=Lax. The admin never reads the session from browser JavaScript —
 * every auth step runs in Server Actions — so the cookies can be httpOnly.
 */
export const sessionCookieOptions = {
  path: '/',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
};
