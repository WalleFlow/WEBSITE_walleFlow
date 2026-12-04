import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { adminMessages } from '@/lib/admin/messages';
import { navItems } from '@/lib/admin/nav';
import type { StaffRole } from '@/lib/auth/roles';
import { AdminWordmark } from './AdminLogo';
import { SidebarNav } from './SidebarNav';
import { SignOutButton } from './SignOutButton';

const { nav, common } = adminMessages;

/** Forest sidebar + cream workspace (docs/02 "Panel admin"). */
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
  const editorItems = navItems.filter((item) => item.role === 'editor');
  const adminItems = role === 'admin' ? navItems.filter((item) => item.role === 'admin') : [];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-[8px] bg-white px-3 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {common.skipToContent}
      </a>
      <aside
        data-surface="forest"
        className="admin-sidebar flex flex-col gap-6 px-3 py-5 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto"
      >
        <div className="flex items-center justify-between px-2.5 text-white">
          <AdminWordmark suffix={common.brandSuffix} />
        </div>
        <SidebarNav items={editorItems} adminItems={adminItems} />
        <div className="mt-auto flex flex-col gap-1 border-t border-white/10 px-2.5 pt-4 text-[0.8125rem]">
          <p className="truncate font-bold text-white" title={email}>
            {name || email}
          </p>
          <p className="text-sage">{nav.roles[role]}</p>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2 text-mist/85 hover:text-white"
          >
            <ExternalLink aria-hidden className="size-4" />
            {nav.viewSite}
          </a>
          <SignOutButton className="mt-1 text-mist/85 hover:text-white" />
          <SignOutButton scope="global" className="pl-6 text-[0.75rem] text-sage hover:text-white" />
        </div>
      </aside>
      <div id="contenido" tabIndex={-1} className="min-w-0 px-5 py-6 outline-none sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto w-full max-w-[1240px]">{children}</div>
      </div>
    </div>
  );
}
