import { createHash, timingSafeEqual } from 'node:crypto';

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Checks `Authorization: Bearer <secret>` in constant time. Both sides are hashed
 * first so the comparison does not leak the secret's length either.
 */
export function isAuthorizedCronRequest(authorization: string | null, secret: string): boolean {
  if (!secret) return false;
  const presented = authorization ?? '';
  const expected = `Bearer ${secret}`;
  return timingSafeEqual(digest(presented), digest(expected));
}
