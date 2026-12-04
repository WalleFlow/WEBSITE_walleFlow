'use client';

import { useEffect } from 'react';
import type Lenis from 'lenis';

const REDUCED = '(prefers-reduced-motion: reduce)';

/**
 * Lenis smooth wheel scrolling for the public site (never in /admin). Loaded after the first
 * idle period so it never competes with the first paint; touch keeps native scrolling.
 * Disabled (and torn down live) when the user prefers reduced motion.
 */
export function SmoothScroll() {
  useEffect(() => {
    const media = window.matchMedia(REDUCED);
    let lenis: Lenis | null = null;
    let cancelled = false;

    const start = () => {
      if (lenis || media.matches) return;
      void import('lenis').then(({ default: LenisCtor }) => {
        if (cancelled || lenis || media.matches) return;
        lenis = new LenisCtor({
          lerp: 0.1,
          smoothWheel: true,
          syncTouch: false,
          autoRaf: true,
          // Modal sheets and anything marked data-lenis-prevent keep native scrolling.
          prevent: (node) => node.closest('dialog') !== null,
        });
      });
    };

    const stop = () => {
      lenis?.destroy();
      lenis = null;
    };

    const onPreferenceChange = () => (media.matches ? stop() : start());

    const hasIdle = typeof window.requestIdleCallback === 'function';
    const handle = hasIdle
      ? window.requestIdleCallback(start, { timeout: 2500 })
      : window.setTimeout(start, 1200);
    media.addEventListener('change', onPreferenceChange);

    return () => {
      cancelled = true;
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      media.removeEventListener('change', onPreferenceChange);
      stop();
    };
  }, []);

  return null;
}
