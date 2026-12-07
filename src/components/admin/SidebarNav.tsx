'use client';

import {
  Activity,
  ChevronDown,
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
import { useId, useState } from 'react';
import { adminMessages } from '@/lib/admin/messages';
import type { NavItem, NavKey, NavLink } from '@/lib/admin/nav';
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

/** The child whose href is the longest prefix of the path (so /admin/seo/home → "Páginas"). */
function currentChild(pathname: string, children: NavLink[]): string | undefined {
  return children
    .filter((child) => isActive(pathname, child.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function SidebarNav({ items, adminItems }: { items: NavItem[]; adminItems: NavItem[] }) {
  const pathname = usePathname();
  const { nav } = adminMessages;
  const baseId = useId();
  // Sub-menus open by themselves inside their module; the chevron overrides that per item.
  const [toggled, setToggled] = useState<Partial<Record<NavKey, boolean>>>({});

  const renderItem = (item: NavItem) => {
    const Icon = icons[item.key] ?? Activity;
    const within = isActive(pathname, item.href);
    const label = nav[item.key];
    const children = item.children ?? [];
    const expanded = children.length > 0 && (toggled[item.key] ?? within);
    const subId = `${baseId}-${item.key}`;
    const activeChild = currentChild(pathname, children);
    return (
      <li key={item.key}>
        <div className="flex items-center gap-0.5">
          <Link
            href={item.href}
            // "page" on the exact page; "true" when a page inside the module is open (detail pages).
            aria-current={within && !activeChild ? (pathname === item.href ? 'page' : 'true') : undefined}
            className={cn(
              'flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-[9px] px-2.5 text-[0.875rem] transition-colors duration-150 lg:h-9',
              within && !activeChild && 'bg-white/12 font-bold text-white',
              within && activeChild && 'font-bold text-white hover:bg-white/[0.06]',
              !within && 'text-mist/85 hover:bg-white/[0.06] hover:text-white',
            )}
          >
            <Icon aria-hidden className={cn('size-[17px] shrink-0', within ? 'text-teal' : 'text-sage')} />
            <span className="truncate">{label}</span>
          </Link>
          {children.length > 0 ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={expanded ? subId : undefined}
              aria-label={nav.subsections.replace('{section}', label)}
              onClick={() => setToggled((current) => ({ ...current, [item.key]: !expanded }))}
              className="grid size-10 shrink-0 place-items-center rounded-[9px] text-sage transition-colors duration-150 hover:bg-white/[0.06] hover:text-white lg:size-9"
            >
              <ChevronDown aria-hidden className={cn('size-4 transition-transform duration-150', expanded && 'rotate-180')} />
            </button>
          ) : null}
        </div>
        {expanded ? (
          <ul id={subId} className="mt-0.5 mb-1 ml-[19px] flex flex-col gap-0.5 border-l border-white/10 pl-2">
            {children.map((child) => {
              const current = child.href === activeChild;
              return (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    aria-current={current ? (pathname === child.href ? 'page' : 'true') : undefined}
                    className={cn(
                      'flex h-9 items-center rounded-[8px] px-2.5 text-[0.8125rem] transition-colors duration-150 lg:h-8',
                      current ? 'bg-white/12 font-bold text-white' : 'text-mist/80 hover:bg-white/[0.06] hover:text-white',
                    )}
                  >
                    <span className="truncate">{child.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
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
