/** RFC 9116 security.txt. `Expires` is always in the future and less than a year away. */

const DAY_MS = 86_400_000;
/** Kept well under the RFC's "less than a year" recommendation; regenerated on every build/revalidation. */
export const SECURITY_TXT_VALIDITY_DAYS = 180;

export interface SecurityTxtInput {
  securityEmail: string;
  /** Absolute URL where this file is served (`Canonical`). */
  canonicalUrl: string;
  /** Absolute URL of the security page (`Policy`); omitted when null. */
  policyUrl: string | null;
  now?: Date;
}

export function buildSecurityTxt({
  securityEmail,
  canonicalUrl,
  policyUrl,
  now = new Date(),
}: SecurityTxtInput): string {
  const expires = new Date(now.getTime() + SECURITY_TXT_VALIDITY_DAYS * DAY_MS);
  expires.setUTCHours(0, 0, 0, 0);
  const lines = [
    `Contact: mailto:${securityEmail}`,
    `Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, 'Z')}`,
    'Preferred-Languages: en, es',
    `Canonical: ${canonicalUrl}`,
    ...(policyUrl ? [`Policy: ${policyUrl}`] : []),
  ];
  return `${lines.join('\n')}\n`;
}
