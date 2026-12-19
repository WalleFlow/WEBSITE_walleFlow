import {
  CarFront,
  Hammer,
  HardHat,
  Sailboat,
  UtensilsCrossed,
  Wine,
  type LucideIcon,
} from 'lucide-react';
import type { SolutionSlug } from '@/lib/routes';
import { cn } from '@/lib/cn';

interface VerticalPanelArtProps {
  slug: SolutionSlug;
  /** Surface of the panel the art sits on. */
  tone: 'white' | 'cream' | 'forest' | 'deep';
  className?: string;
}

/** A large and a small thin-stroke icon per vertical (Lucide). */
const ART: Record<SolutionSlug, readonly [LucideIcon, LucideIcon]> = {
  rentals: [Sailboat, CarFront],
  'construction-home-services': [HardHat, Hammer],
  'restaurants-bars': [UtensilsCrossed, Wine],
};

/**
 * The illustration of a vertical in its SolutionPanel (docs/02, Revisión v2): two line icons at
 * low opacity behind the mockup, clipped to the panel. Decorative. Drifts a little with the
 * panel's pointer tilt (--tilt-nx / --tilt-ny, set by VerticalArtTilt).
 */
export function VerticalPanelArt({ slug, tone, className }: VerticalPanelArtProps) {
  const [Large, Small] = ART[slug];

  return (
    <span
      aria-hidden="true"
      className={cn(
        'vertical-art pointer-events-none absolute inset-0 overflow-hidden rounded-card',
        tone === 'white' || tone === 'cream' ? 'text-forest/12' : 'text-white/10',
        className,
      )}
    >
      {/* Stroke widths in viewBox units, so the lines stay ≈ 1.5px at the CSS sizes. */}
      <Large strokeWidth={0.16} className="vertical-art-large" />
      <Small strokeWidth={0.42} className="vertical-art-small" />
    </span>
  );
}
