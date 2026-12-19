import { cn } from '@/lib/cn';

interface SurfaceTileProps {
  /** The surface the graphic inside was drawn for (docs/02-diseno.md, "Revisión v3"). */
  surface: 'deep' | 'forest' | 'white' | 'cream';
  className?: string;
  children: React.ReactNode;
}

/**
 * A framed panel that keeps a graphic on the surface it was drawn for while the section around it
 * uses the inverted one (docs/02-diseno.md, "Revisión v3 · Baldosas"). It sets `data-surface`, so
 * every surface token inside resolves for the tile, not for the section. One tile per graphic,
 * never nested. Padding is the caller's (`className`): pieces differ too much for one value.
 */
export function SurfaceTile({ surface, className, children }: SurfaceTileProps) {
  return (
    <div data-surface={surface} data-surface-tile="" className={cn('surface-tile', className)}>
      {children}
    </div>
  );
}
