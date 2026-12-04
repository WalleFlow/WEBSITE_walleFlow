import { getSettings } from '@/lib/content';
import { pageUrl } from '@/lib/seo/routes';
import { buildSecurityTxt } from '@/lib/seo/security-txt';
import { absoluteUrl } from '@/lib/seo/site';

/** Regenerated daily so `Expires` never goes stale on a long-lived deployment. */
export const revalidate = 86400;

/** `/.well-known/security.txt` (RFC 9116). Contact = the security email from the settings. */
export async function GET() {
  const settings = await getSettings();
  const body = buildSecurityTxt({
    securityEmail: settings.emails.security,
    canonicalUrl: absoluteUrl('/.well-known/security.txt'),
    policyUrl: pageUrl('security', 'en'),
  });
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
