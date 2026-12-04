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
