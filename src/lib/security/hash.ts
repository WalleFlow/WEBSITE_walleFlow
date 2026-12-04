import { createHash } from 'node:crypto';

/** `sha256(salt + value)` as hex. Used for IP hashes and rate-limit keys (docs/06 · Datos). */
export function saltedHash(salt: string, value: string): string {
  return createHash('sha256').update(salt + value).digest('hex');
}

/** Rate-limit keys stored in `rate_limit_hits.key`: a scope prefix plus a salted hash. */
export function leadRateLimitKeys(salt: string, ip: string, email: string) {
  return {
    ip: `lead:ip:${saltedHash(salt, ip)}`,
    email: `lead:email:${saltedHash(salt, email.trim().toLowerCase())}`,
  };
}
