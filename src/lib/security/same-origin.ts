/**
 * CSRF check for state-changing Route Handlers that browsers reach with a form POST
 * (SA-012). Accepts the request when its `Origin` is this deployment (the request host, or
 * NEXT_PUBLIC_SITE_URL) and the browser does not flag it as cross-site; with no `Origin`
 * header, only an explicit `Sec-Fetch-Site: same-origin` is accepted.
 */
export function isSameOriginRequest(headers: Pick<Headers, 'get'>): boolean {
  const fetchSite = headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return false;

  const origin = headers.get('origin');
  if (!origin || origin === 'null') return fetchSite === 'same-origin';

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  const requestHost = (headers.get('x-forwarded-host') ?? headers.get('host'))
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (requestHost) allowed.add(requestHost);
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (site) allowed.add(new URL(site).host.toLowerCase());
  } catch {
    // Ignore a malformed site URL: the request host still applies.
  }
  return allowed.has(originHost);
}
