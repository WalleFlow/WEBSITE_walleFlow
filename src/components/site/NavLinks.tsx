'use client';

import { m, useSpring, useTransform } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import { springOptions } from '@/components/motion/springs';
import { prefersReducedMotion } from '@/components/motion/useReducedMotionPreference';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { linkState, type LinkItem } from './navItems';

interface NavLinksProps {
  label: string;
  items: readonly LinkItem[];
  className?: string;
}

/**
 * Desktop links. A glass highlight glides (ui spring) to the link under the pointer or focus and
 * rests on the current section. It is a full-width layer revealed with clip-path, so the motion
 * stays on the compositor (no width or left animation).
 */
export function NavLinks({ label, items, className }: NavLinksProps) {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);
  const left = useSpring(0, springOptions.ui);
  const right = useSpring(0, springOptions.ui);
  const opacity = useSpring(0, { ...springOptions.ui, stiffness: 300 });
  const clipPath = useTransform(() => `inset(0px ${right.get()}px 0px ${left.get()}px round 999px)`);
  const visible = useRef(false);

  const moveTo = useCallback(
    (target: HTMLElement | null) => {
      const list = listRef.current;
      if (!list) return;
      const instant = prefersReducedMotion();
      if (!target) {
        visible.current = false;
        if (instant) opacity.jump(0);
        else opacity.set(0);
        return;
      }
      // Rects, not offsetLeft: each link sits in its own positioned <li>.
      const box = list.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const l = rect.left - box.left;
      const r = box.right - rect.right;
      if (!visible.current || instant) {
        // Appear in place; only glide between links.
        left.jump(l);
        right.jump(r);
      } else {
        left.set(l);
        right.set(r);
      }
      visible.current = true;
      if (instant) opacity.jump(1);
      else opacity.set(1);
    },
    [left, right, opacity],
  );

  const restOnCurrent = useCallback(() => {
    moveTo(listRef.current?.querySelector<HTMLElement>('a[aria-current]') ?? null);
  }, [moveTo]);

  useEffect(() => {
    restOnCurrent();
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      visible.current = false;
      restOnCurrent();
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [pathname, restOnCurrent]);

  return (
    <nav aria-label={label} className={className}>
      <ul
        ref={listRef}
        className="relative flex items-center"
        onPointerLeave={restOnCurrent}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) restOnCurrent();
        }}
      >
        <m.li
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-full rounded-pill bg-[rgb(255_255_255/0.08)] shadow-[inset_0_1px_0_rgb(255_255_255/0.1)]"
          style={{ clipPath, opacity }}
        />
        {items.map((item) => {
          const state = linkState(pathname, item.href);
          return (
            <li key={item.href} className="relative">
              <Link
                href={item.href}
                aria-current={state}
                onPointerEnter={(event) => moveTo(event.currentTarget)}
                onFocus={(event) => moveTo(event.currentTarget)}
                className={
                  'flex h-11 items-center rounded-pill px-4 text-ui transition-colors duration-200 ' +
                  (state ? 'text-fg-strong' : 'text-fg hover:text-fg-strong')
                }
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
