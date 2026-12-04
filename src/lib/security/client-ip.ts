import { isIP } from 'node:net';

/**
 * Client IP from the request headers. On Vercel `x-real-ip` and `x-forwarded-for` are set by
 * the platform (client values are overwritten). `null` when nothing usable is present.
 */
export function clientIpFrom(headers: Pick<Headers, 'get'>): string | null {
  const candidates = [
    headers.get('x-real-ip'),
    headers.get('x-forwarded-for')?.split(',')[0],
  ];
  for (const candidate of candidates) {
    const value = candidate?.trim();
    if (value && value.length <= 64 && /^[0-9A-Fa-f:.]+$/.test(value)) return value;
  }
  return null;
}

/** The 8 hextets of a valid IPv6 address (no zone), or null. Embedded IPv4 tails are expanded. */
function ipv6Hextets(address: string): number[] | null {
  if (isIP(address) !== 6) return null;
  let text = address.toLowerCase();
  const v4 = /(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text);
  if (v4) {
    const [a, b, c, d] = v4.slice(1).map(Number) as [number, number, number, number];
    text = `${text.slice(0, v4.index)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head = '', tail] = text.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const missing = tail === undefined ? 0 : 8 - left.length - right.length;
  const parts = [...left, ...Array<string>(missing).fill('0'), ...right];
  if (parts.length !== 8) return null;
  const hextets = parts.map((part) => Number.parseInt(part, 16));
  return hextets.every((value) => Number.isInteger(value) && value >= 0 && value <= 0xffff)
    ? hextets
    : null;
}

/**
 * Rate-limit identity of a client address (SA-009). IPv4 is kept as is. IPv6 is grouped by
 * its /64 prefix (one subscriber usually owns a whole /64), written as `xxxx:xxxx:xxxx:xxxx::/64`.
 * IPv4-mapped IPv6 (`::ffff:a.b.c.d`) becomes the plain IPv4 address. Anything unparseable is
 * returned unchanged (it still gets its own bucket).
 */
export function rateLimitIdentity(ip: string): string {
  const value = ip.trim();
  if (isIP(value) === 4) return value;
  const hextets = ipv6Hextets(value);
  if (!hextets) return value;
  const isMapped = hextets.slice(0, 5).every((h) => h === 0) && hextets[5] === 0xffff;
  if (isMapped) {
    const [, , , , , , hi = 0, lo = 0] = hextets;
    return `${hi >> 8}.${hi & 0xff}.${lo >> 8}.${lo & 0xff}`;
  }
  return `${hextets
    .slice(0, 4)
    .map((h) => h.toString(16))
    .join(':')}::/64`;
}
