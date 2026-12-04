import { cn } from '@/lib/cn';
import { W_MARK_STROKES, W_MARK_TRANSFORM, W_MARK_VIEWBOX } from './wMark';

interface WAssembleProps {
  /** Size and colour (the strokes use currentColor). */
  className?: string;
}

/**
 * The "W" mark drawing itself: each stroke slides in along its own slant, unmasked by the edge of
 * the mark's box, one after the other. CSS only (src/styles/brand-chrome.css): it plays on load
 * when visible, and once on entry when it starts below the fold (SceneObserver marks it
 * `data-rise="pending"` until then). Without JavaScript it plays on load; with reduced motion the
 * mark is simply complete. Decorative.
 */
export function WAssemble({ className }: WAssembleProps) {
  return (
    <svg
      viewBox={W_MARK_VIEWBOX}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      data-rise=""
      data-rise-from="w"
      className={cn('w-assemble', className)}
    >
      {W_MARK_STROKES.map((d, index) => (
        <g key={d} data-w-stroke={index} style={{ '--i': index } as React.CSSProperties}>
          <path d={d} transform={W_MARK_TRANSFORM} />
        </g>
      ))}
    </svg>
  );
}
