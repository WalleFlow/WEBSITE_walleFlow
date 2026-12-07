'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export interface JumpNavItem {
  /** Id of the block on the page (the link target). */
  id: string;
  label: string;
}

/**
 * Sticky "jump to section" bar for long admin pages: one chip per block, the block in view is
 * marked (`aria-current`), and the bar scrolls sideways on narrow screens. It sticks below the
 * mobile top bar (64px) and at the top of the window from `lg`.
 */
export function JumpNav({ label, items }: { label: string; items: JumpNavItem[] }) {
  const [active, setActive] = useState<string | undefined>(items[0]?.id);
  const list = useRef<HTMLUListElement>(null);
  const ids = items.map((item) => item.id).join('|');

  useEffect(() => {
    const order = ids.split('|');
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = order.find((id) => visible.has(id));
        if (first) setActive(first);
      },
      // A block counts as "current" while it crosses the band just below the sticky bars.
      { rootMargin: '-140px 0px -55% 0px' },
    );
    for (const id of order) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [ids]);

  // Keep the current chip visible inside the sideways-scrolling list.
  useEffect(() => {
    const container = list.current;
    const chip = container?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!container || !chip) return;
    const left = chip.offsetLeft - container.offsetLeft;
    if (
      left < container.scrollLeft ||
      left + chip.offsetWidth > container.scrollLeft + container.clientWidth
    ) {
      container.scrollTo({ left: Math.max(0, left - 16) });
    }
  }, [active]);

  if (items.length < 2) return null;

  return (
    <nav
      aria-label={label}
      className="admin-jumpnav sticky top-16 z-30 -mx-5 mb-5 border-b border-forest/10 bg-cream/95 px-5 py-2.5 backdrop-blur-[2px] sm:-mx-8 sm:px-8 lg:top-0 lg:-mx-10 lg:px-10"
    >
      <ul ref={list} className="flex gap-2 overflow-x-auto">
        {items.map((item) => {
          const current = item.id === active;
          return (
            <li key={item.id} className="shrink-0">
              <a
                href={`#${item.id}`}
                aria-current={current ? 'true' : undefined}
                onClick={() => setActive(item.id)}
                className={cn(
                  'inline-flex h-8 items-center rounded-full border px-3 text-[0.8125rem] font-bold whitespace-nowrap transition-colors duration-150',
                  current
                    ? 'border-forest bg-forest text-white'
                    : 'border-forest/15 bg-white text-forest hover:border-forest/40',
                )}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
