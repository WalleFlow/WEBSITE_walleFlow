'use client';

import { m, useSpring } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { springOptions } from '@/components/motion/springs';
import { prefersReducedMotion } from '@/components/motion/useReducedMotionPreference';

const MAX = 6; // px, docs/02: subtle magnet, hero CTA only

/** Pulls its child up to 6px towards a fine pointer (mouse/trackpad), springing back on leave. */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(0, springOptions.ui);
  const y = useSpring(0, springOptions.ui);

  const onPointerMove = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const dx = (event.clientX - (box.left + box.width / 2)) / (box.width / 2);
    const dy = (event.clientY - (box.top + box.height / 2)) / (box.height / 2);
    x.set(Math.max(-1, Math.min(1, dx)) * MAX);
    y.set(Math.max(-1, Math.min(1, dy)) * MAX * 0.6);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <m.span
      ref={ref}
      className={className ?? 'inline-flex'}
      style={{ x, y }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
    >
      {children}
    </m.span>
  );
}
