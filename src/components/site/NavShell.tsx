'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/components/motion/useReducedMotionPreference';

interface NavShellProps {
  children: React.ReactNode;
}

const COMPACT_AFTER = 80;
const HIDE_AFTER = 320;
const HIDE_VELOCITY = 900; // px/s, smoothed

/**
 * Floating glass pill (forest tokens on any page surface). Compacts past 80px; hides on a fast downward scroll past 320px; shows
 * again on any upward scroll, at the top, or when focus enters it. No React state: the scroll
 * handler writes data attributes, CSS does the motion. Reduced motion: never compacts or hides.
 */
export function NavShell({ children }: NavShellProps) {
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;

    let lastY = window.scrollY;
    let lastTime = performance.now();
    let velocity = 0;
    let frame = 0;

    const setFlag = (name: string, on: boolean) => {
      if (on) pill.setAttribute(name, '');
      else pill.removeAttribute(name);
    };

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const now = performance.now();
      const dt = Math.max(now - lastTime, 1);
      // Exponential smoothing so a single wheel tick does not read as a fling.
      velocity = velocity * 0.6 + (((y - lastY) / dt) * 1000) * 0.4;

      if (prefersReducedMotion()) {
        setFlag('data-compact', false);
        setFlag('data-hidden', false);
      } else {
        setFlag('data-compact', y > COMPACT_AFTER);
        const focusInside = pill.contains(document.activeElement);
        if (y <= HIDE_AFTER || y < lastY || focusInside) setFlag('data-hidden', false);
        else if (velocity > HIDE_VELOCITY) setFlag('data-hidden', true);
      }

      lastY = y;
      lastTime = now;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onFocusIn = () => setFlag('data-hidden', false);

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    pill.addEventListener('focusin', onFocusIn);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      pill.removeEventListener('focusin', onFocusIn);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-gutter">
      <div
        ref={pillRef}
        data-nav-pill=""
        // Chrome stays dark green glass on every surface (docs/02-diseno.md, "Revisión v3"): its
        // tokens resolve for forest, not for the cream page. `glass` paints the background.
        data-surface="forest"
        className={
          'glass pointer-events-auto flex h-15 w-full max-w-full origin-top items-center rounded-pill ' +
          'pr-2 pl-5 lg:w-auto ' +
          '[transition:scale_var(--duration-spring-ui)_var(--ease-spring-ui),translate_320ms_var(--ease-ios),opacity_320ms_var(--ease-ios),background-color_320ms_var(--ease-ios)] ' +
          '[--glass-alpha:84%] data-compact:scale-94 data-compact:[--glass-alpha:88%] ' +
          'data-hidden:-translate-y-[140%] data-hidden:opacity-0'
        }
      >
        {children}
      </div>
    </div>
  );
}
