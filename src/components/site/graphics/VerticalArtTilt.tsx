'use client';

import type { PointerEvent, ReactNode } from 'react';

interface VerticalArtTiltProps {
  className?: string;
  /** Forwarded surface of the panel (white / forest). */
  surface: string;
  children: ReactNode;
}

const FINE = '(pointer: fine) and (prefers-reduced-motion: no-preference)';

/**
 * The surface of a SolutionPanel with a gentle pointer tilt: with a fine pointer and motion
 * allowed, it writes --tilt-nx / --tilt-ny (the pointer's offset, -0.5…0.5; ≤ 4° once applied) for the mockup and the art inside
 * (home-graphics.css). Touch, coarse pointers and reduced motion get a still panel.
 */
export function VerticalArtTilt({ className, surface, children }: VerticalArtTiltProps) {
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !window.matchMedia(FINE).matches) return;
    const node = event.currentTarget;
    const box = node.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    // -0.5…0.5 across the panel; the CSS turns it into at most ±4° (home-graphics.css).
    node.style.setProperty('--tilt-nx', x.toFixed(3));
    node.style.setProperty('--tilt-ny', y.toFixed(3));
    node.dataset.tilting = '';
  };

  const onLeave = (event: PointerEvent<HTMLDivElement>) => {
    const node = event.currentTarget;
    node.style.removeProperty('--tilt-nx');
    node.style.removeProperty('--tilt-ny');
    delete node.dataset.tilting;
  };

  return (
    <div
      data-surface={surface}
      data-tilt=""
      className={className}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </div>
  );
}
