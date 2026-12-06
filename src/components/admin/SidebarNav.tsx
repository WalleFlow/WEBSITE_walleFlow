'use client';

import {
  Activity,
  BarChart3,
  FileText,
  Gauge,
  History,
  Home,
  Image as ImageIcon,
  Inbox,
  LayoutTemplate,
  type LucideIcon,
  MessagesSquare,
  Scale,
  Search,
  Settings,
  Users,
  BookOpen,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { adminMessages } from '@/lib/admin/messages';
import type { NavItem, NavKey } from '@/lib/admin/nav';
import { cn } from '@/lib/cn';

const icons: Record<NavKey, LucideIcon> = {
  home: Home,
  leads: Inbox,
  content: LayoutTemplate,
  faqs: MessagesSquare,
  posts: BookOpen,
  landings: FileText,
  seo: Search,
  media: ImageIcon,
  legal: Scale,
  tracking: BarChart3,
  settings: Settings,
  users: Users,
  audit: History,
  system: Gauge,
};

function isActive(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ items, adminItems }: { items: NavItem[]; adminItems: NavItem[] }) {
  const pathname = usePathname();
  const { nav } = adminMessages;

  const renderItem = (item: NavItem) => {
    const Icon = icons[item.key] ?? Activity;
    const active = isActive(pathname, item.href);
    return (
      <li key={item.key}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex h-10 items-center gap-2.5 lg:h-9 rounded-[9px] px-2.5 text-[0.875rem] transition-colors duration-150',
            active ? 'bg-white/12 font-bold text-white' : 'text-mist/85 hover:bg-white/[0.06] hover:text-white',
          )}
        >
          <Icon aria-hidden className={cn('size-[17px] shrink-0', active ? 'text-teal' : 'text-sage')} />
          <span className="truncate">{nav[item.key]}</span>
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label={nav.label} className="flex flex-col gap-5">
      <ul className="flex flex-col gap-0.5">{items.map(renderItem)}</ul>
      {adminItems.length > 0 ? (
        <div>
          <p className="mb-1.5 px-2.5 text-[0.6875rem] font-bold tracking-[0.08em] text-sage uppercase">{nav.adminGroup}</p>
          <ul className="flex flex-col gap-0.5">{adminItems.map(renderItem)}</ul>
        </div>
      ) : null}
    </nav>
  );
}
