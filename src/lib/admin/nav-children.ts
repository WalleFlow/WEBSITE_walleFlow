import 'server-only';
import { legalDocKeys } from '@/content/schema/legal';
import { contentPages } from '@/content/schema/sections';
import { adminMessages } from '@/lib/admin/messages';
import type { NavItem, NavKey, NavLink } from '@/lib/admin/nav';

const { content, legal, nav, seo } = adminMessages;

/**
 * Sub-pages listed under a module in the sidebar, so an editor reaches a page without
 * scrolling the module's index. Built on the server: the schemas stay out of the client bundle.
 */
function childrenOf(key: NavKey): NavLink[] | undefined {
  const pageLabels: Record<string, string> = content.pages;
  const docLabels: Record<string, string> = legal.docs;
  switch (key) {
    case 'content':
      return contentPages.map((page) => ({
        href: `/admin/contenido/${page}`,
        label: pageLabels[page] ?? page,
      }));
    case 'legal':
      return legalDocKeys.map((doc) => ({
        href: `/admin/legales/${doc}`,
        label: docLabels[doc] ?? doc,
      }));
    case 'seo':
      return [
        { href: '/admin/seo', label: nav.seoPages },
        { href: '/admin/seo/redirecciones', label: seo.redirects },
      ];
    default:
      return undefined;
  }
}

export function withChildren(items: readonly NavItem[]): NavItem[] {
  return items.map((item) => {
    const children = childrenOf(item.key);
    return children ? { ...item, children } : item;
  });
}
