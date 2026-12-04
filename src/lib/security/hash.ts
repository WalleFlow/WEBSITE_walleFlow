import { createHash } from 'node:crypto';
import { rateLimitIdentity } from './client-ip';

/** `sha256(salt + value)` as hex. Used for IP hashes and rate-limit keys (docs/06 · Datos). */
export function saltedHash(salt: string, value: string): string {
  return createHash('sha256').update(salt + value).digest('hex');
}

/**
 * Rate-limit keys stored in `rate_limit_hits.key`: a scope prefix plus a salted hash.
 * The IP is grouped first (IPv6 by /64, SA-009).
 */
export function leadRateLimitKeys(salt: string, ip: string, email: string) {
  return {
    ip: `lead:ip:${saltedHash(salt, rateLimitIdentity(ip))}`,
    email: `lead:email:${saltedHash(salt, email.trim().toLowerCase())}`,
  };
}
