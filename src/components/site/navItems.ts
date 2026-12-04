import type { AppPathname } from '@/lib/i18n/routing';

export type NavLabelKey = 'howItWorks' | 'solutions' | 'security' | 'about' | 'contact';

export interface NavItem {
  href: AppPathname;
  labelKey: NavLabelKey;
}

/** Main navigation (docs/01). Insights joins when it has published articles (phase 6). */
export const mainNav: readonly NavItem[] = [
  { href: '/how-it-works', labelKey: 'howItWorks' },
  { href: '/solutions', labelKey: 'solutions' },
  { href: '/security', labelKey: 'security' },
  { href: '/about', labelKey: 'about' },
];

/** The mobile menu adds Contact (docs/03 · Global). */
export const mobileNav: readonly NavItem[] = [...mainNav, { href: '/contact', labelKey: 'contact' }];

/** A link is current on its own page and "in section" on its sub-pages (e.g. a solution). */
export function linkState(pathname: string, href: string): 'page' | 'true' | undefined {
  if (pathname === href) return 'page';
  if (href !== '/' && pathname.startsWith(`${href}/`)) return 'true';
  return undefined;
}

export interface LinkItem {
  href: AppPathname;
  label: string;
}
