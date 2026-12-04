import { cn } from '@/lib/cn';
import { W_MARK_STROKES, W_MARK_TRANSFORM, W_MARK_VIEWBOX } from './wMark';

export interface WStrokesProps {
  /** `on-forest`: white at ~4%. `on-cream`: forest at ~5%. Never enough to touch text contrast. */
  tone?: 'on-forest' | 'on-cream';
  /** Where the huge mark sits inside its section. */
  align?: 'right' | 'left' | 'center';
  /** Slow drift of each stroke (at most ~24px over 18–24s), paused off screen. */
  drift?: boolean;
  className?: string;
}

/**
 * Decorative background: the three slanted strokes of the "W" at a huge scale. Absolutely
 * positioned and clipped by its own box, so drop it as the first child of any `relative` section.
 * Hidden from assistive technology and from the pointer. Styles: src/styles/brand-chrome.css.
 */
export function WStrokes({ tone = 'on-forest', align = 'right', drift = false, className }: WStrokesProps) {
  return (
    <div
      aria-hidden="true"
      data-w-strokes={align}
      data-tone={tone}
      data-scene={drift ? '' : undefined}
      data-drift={drift ? '' : undefined}
      className={cn('w-strokes', className)}
    >
      <svg viewBox={W_MARK_VIEWBOX} fill="currentColor" focusable="false" className="w-strokes-svg">
        {W_MARK_STROKES.map((d, index) => (
          <g key={d} data-w-drift={index}>
            <path d={d} transform={W_MARK_TRANSFORM} />
          </g>
        ))}
      </svg>
    </div>
  );
}
