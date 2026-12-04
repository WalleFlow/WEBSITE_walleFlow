'use client';

import { LazyMotion } from 'motion/react';

const loadDomAnimation = () => import('./features').then((mod) => mod.domAnimation);

/**
 * Site-wide motion features (animations, gestures without drag), loaded after hydration.
 * Use the `m` component inside; `strict` forbids the heavier `motion` component.
 * Drag/layout (domMax) is loaded only where needed, e.g. by the mobile menu sheet.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadDomAnimation} strict>
      {children}
    </LazyMotion>
  );
}
