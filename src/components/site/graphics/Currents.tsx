import { cn } from '@/lib/cn';

interface CurrentsProps {
  /** Path data in the coordinates of `viewBox`. Each one is a line with a drop travelling along it. */
  paths: readonly string[];
  viewBox: string;
  /** Defaults to `xMidYMid slice`: uniform scale, cropped, so 1px lines stay 1px. */
  preserveAspectRatio?: string;
  /** `on-forest`: sage lines (default). `on-cream`: forest hairlines (home-graphics.css). */
  tone?: 'on-forest' | 'on-cream';
  className?: string;
}

/**
 * "The current" (docs/02, Revisión v2): 1px sage lines with teal drops travelling along them
 * (`stroke-dashoffset` on a dash normalised by `pathLength`). A `data-scene`, paused off screen;
 * with reduced motion the drops rest part-way along their lines. Decorative.
 */
export function Currents({
  paths,
  viewBox,
  preserveAspectRatio = 'xMidYMid slice',
  tone = 'on-forest',
  className,
}: CurrentsProps) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-scene=""
      data-current-tone={tone}
      className={cn('currents', className)}
    >
      {paths.map((d) => (
        <path key={`line-${d}`} d={d} className="current-line" vectorEffect="non-scaling-stroke" />
      ))}
      {paths.map((d, index) => (
        <path
          key={`halo-${d}`}
          d={d}
          pathLength={100}
          className="current-drop current-halo"
          vectorEffect="non-scaling-stroke"
          style={{ '--d': index } as React.CSSProperties}
        />
      ))}
      {paths.map((d, index) => (
        <path
          key={`drop-${d}`}
          d={d}
          pathLength={100}
          className="current-drop"
          vectorEffect="non-scaling-stroke"
          style={{ '--d': index } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
