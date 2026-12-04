/** Strings of the consent islands, resolved on the server and passed as props (D-030). */
export interface ConsentStrings {
  banner: {
    label: string;
    title: string;
    body: string;
    acceptAll: string;
    reject: string;
    choose: string;
  };
  preferences: {
    title: string;
    close: string;
    save: string;
    alwaysActive: string;
    gpc: string;
    policy: string;
    /** Localized URL of the Cookie Policy. */
    policyHref: string;
  };
  categories: Record<
    'necessary' | 'analytics' | 'marketing',
    { name: string; description: string }
  >;
}
