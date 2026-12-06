import { ExternalLink } from 'lucide-react';
import { adminMessages } from '@/lib/admin/messages';
import type { NavItem } from '@/lib/admin/nav';
import type { StaffRole } from '@/lib/auth/roles';
import { SidebarNav } from './SidebarNav';
import { SignOutButton } from './SignOutButton';

const { nav } = adminMessages;

/** Section links + account block: the desktop sidebar and the mobile drawer render the same body. */
export function SidebarBody({
  role,
  email,
  name,
  items,
  adminItems,
}: {
  role: StaffRole;
  email: string;
  name: string | null;
  items: NavItem[];
  adminItems: NavItem[];
}) {
  return (
    <>
      <SidebarNav items={items} adminItems={adminItems} />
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
    </>
  );
}
