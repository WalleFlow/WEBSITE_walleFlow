/** Internal keys received by the dynamic route segments (the routing table maps them to URLs). */
export const solutionSlugs = ['rentals', 'construction-home-services', 'restaurants-bars'] as const;
export const legalDocs = ['terms', 'privacy', 'cookies', 'acceptable-use', 'disclosures', 'refunds'] as const;

export type SolutionSlug = (typeof solutionSlugs)[number];
export type LegalDoc = (typeof legalDocs)[number];

export function isSolutionSlug(value: string): value is SolutionSlug {
  return (solutionSlugs as readonly string[]).includes(value);
}

export function isLegalDoc(value: string): value is LegalDoc {
  return (legalDocs as readonly string[]).includes(value);
}
