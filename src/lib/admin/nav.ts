import type { StaffRole } from '@/lib/auth/roles';

export type NavKey =
  | 'home'
  | 'leads'
  | 'content'
  | 'faqs'
  | 'posts'
  | 'landings'
  | 'seo'
  | 'media'
  | 'legal'
  | 'tracking'
  | 'settings'
  | 'users'
  | 'audit'
  | 'system';

export interface NavLink {
  href: string;
  label: string;
}

export interface NavItem {
  key: NavKey;
  href: string;
  role: StaffRole;
  /** Sub-pages shown under the item in the sidebar (see nav-children.ts). */
  children?: NavLink[];
}

/** Admin modules (docs/04) and the minimum role of each. */
export const navItems: readonly NavItem[] = [
  { key: 'home', href: '/admin', role: 'editor' },
  { key: 'leads', href: '/admin/leads', role: 'editor' },
  { key: 'content', href: '/admin/contenido', role: 'editor' },
  { key: 'faqs', href: '/admin/faqs', role: 'editor' },
  { key: 'posts', href: '/admin/recursos', role: 'editor' },
  { key: 'landings', href: '/admin/landings', role: 'editor' },
  { key: 'seo', href: '/admin/seo', role: 'editor' },
  { key: 'media', href: '/admin/medios', role: 'editor' },
  { key: 'legal', href: '/admin/legales', role: 'admin' },
  { key: 'tracking', href: '/admin/medicion', role: 'admin' },
  { key: 'settings', href: '/admin/configuracion', role: 'admin' },
  { key: 'users', href: '/admin/usuarios', role: 'admin' },
  { key: 'audit', href: '/admin/auditoria', role: 'admin' },
  { key: 'system', href: '/admin/sistema', role: 'admin' },
];
