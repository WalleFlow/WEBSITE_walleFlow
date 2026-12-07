import type { ReactNode } from 'react';
import { adminMessages } from '@/lib/admin/messages';
import { navItems } from '@/lib/admin/nav';
import { withChildren } from '@/lib/admin/nav-children';
import type { StaffRole } from '@/lib/auth/roles';
import { AdminWordmark } from './AdminLogo';
import { MobileNav } from './MobileNav';
import { SidebarBody } from './SidebarBody';

const { nav, common } = adminMessages;

/**
 * Forest sidebar + cream workspace (docs/02 "Panel admin"). From `lg` the sidebar is a sticky
 * column; below it collapses into a sticky top bar whose "Menú" button opens it as a drawer,
 * so the page content starts in the first screen.
 */
export function AdminShell({
  role,
  email,
  name,
  children,
}: {
  role: StaffRole;
  email: string;
  name: string | null;
  children: ReactNode;
}) {
  const editorItems = withChildren(navItems.filter((item) => item.role === 'editor'));
  const adminItems = role === 'admin' ? withChildren(navItems.filter((item) => item.role === 'admin')) : [];
  const body = <SidebarBody role={role} email={email} name={name} items={editorItems} adminItems={adminItems} />;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-[8px] bg-white px-3 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {common.skipToContent}
      </a>
      <header
        data-surface="forest"
        className="admin-sidebar sticky top-0 z-40 flex h-16 items-center justify-between gap-4 px-4 sm:px-8 lg:hidden"
      >
        <span className="text-white">
          <AdminWordmark suffix={common.brandSuffix} />
        </span>
        <MobileNav
          brand={<AdminWordmark suffix={common.brandSuffix} />}
          menuLabel={nav.menu}
          closeLabel={nav.closeMenu}
        >
          {body}
        </MobileNav>
      </header>
      <aside
        data-surface="forest"
        className="admin-sidebar hidden flex-col gap-6 px-3 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto"
      >
        <div className="flex items-center justify-between px-2.5 text-white">
          <AdminWordmark suffix={common.brandSuffix} />
        </div>
        {body}
      </aside>
      <div id="contenido" tabIndex={-1} className="min-w-0 px-5 py-6 outline-none sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto w-full max-w-[1240px]">{children}</div>
      </div>
    </div>
  );
}
