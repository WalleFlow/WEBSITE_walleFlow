'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * One observer for the whole public site (styles in src/styles/motion.css):
 * - `[data-scene]`: looping CSS choreographies. Paused (`data-paused`) while off screen.
 * - `[data-rise]`: blocks that enter once. Only the ones that start below the fold are hidden
 *   (`data-rise="pending"`), so nothing visible on load ever flickers; they become `in` on entry.
 * Renders nothing. With reduced motion it does not touch the page.
 */
export function SceneObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
    const rises = Array.from(document.querySelectorAll<HTMLElement>('[data-rise]'));

    const sceneObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const node = entry.target as HTMLElement;
          if (entry.isIntersecting) node.removeAttribute('data-paused');
          else node.setAttribute('data-paused', '');
        }
      },
      { rootMargin: '10% 0px 10% 0px' },
    );
    for (const scene of scenes) sceneObserver.observe(scene);

    const riseObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const node = entry.target as HTMLElement;
          node.dataset.rise = 'in';
          riseObserver.unobserve(node);
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    const fold = window.innerHeight;
    for (const node of rises) {
      if (node.dataset.rise === 'in') continue;
      if (node.getBoundingClientRect().top < fold * 0.92) {
        node.dataset.rise = 'in';
        continue;
      }
      node.dataset.rise = 'pending';
      riseObserver.observe(node);
    }

    return () => {
      sceneObserver.disconnect();
      riseObserver.disconnect();
      for (const scene of scenes) scene.removeAttribute('data-paused');
      // Back to the neutral state (visible), so a re-run (route change, strict mode) re-evaluates them.
      for (const node of rises) if (node.dataset.rise === 'pending') node.dataset.rise = '';
    };
  }, [pathname]);

  return null;
}
