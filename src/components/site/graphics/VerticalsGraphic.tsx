import { Car, HardHat, Sailboat, UtensilsCrossed, Wine, Wrench, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { SolutionSlug } from '@/lib/routes';
import { Currents } from './Currents';

interface VerticalsGraphicProps {
  /** On a vertical's own page: that vertical's icon becomes the emblem, the others step back. */
  active?: SolutionSlug;
  className?: string;
}

interface Node {
  slug: SolutionSlug;
  Icon: LucideIcon;
  /** Centre and diameter, in % of the square stage. */
  x: number;
  y: number;
  size: number;
  /** Float period and phase, so the cluster never moves in step. */
  float: string;
  delay: string;
}

/** The three verticals, large, then a smaller companion icon for each. */
const CLUSTER: readonly Node[] = [
  { slug: 'rentals', Icon: Sailboat, x: 32, y: 31, size: 40, float: '7s', delay: '0s' },
  { slug: 'construction-home-services', Icon: HardHat, x: 71, y: 47, size: 35, float: '8.5s', delay: '-3s' },
  { slug: 'restaurants-bars', Icon: UtensilsCrossed, x: 37, y: 75, size: 31, float: '7.8s', delay: '-5s' },
  { slug: 'rentals', Icon: Car, x: 74, y: 14, size: 15, float: '6.4s', delay: '-2s' },
  { slug: 'construction-home-services', Icon: Wrench, x: 87, y: 80, size: 14, float: '6.8s', delay: '-4s' },
  { slug: 'restaurants-bars', Icon: Wine, x: 11, y: 57, size: 14, float: '7.2s', delay: '-1s' },
];

/** Currents between the nodes (400 × 400): the drops travel under the discs. */
const CLUSTER_CURRENTS = [
  'M128 124 C 200 104 246 146 284 188',
  'M284 188 C 262 258 214 300 148 300',
  'M148 300 C 92 262 98 182 128 124',
  'M296 56 C 306 104 296 150 284 188',
  'M44 228 C 84 246 112 286 148 300',
  'M348 320 C 330 274 302 230 284 188',
] as const;

const EMBLEM: Record<SolutionSlug, LucideIcon> = {
  rentals: Sailboat,
  'construction-home-services': HardHat,
  'restaurants-bars': UtensilsCrossed,
};

function Disc({ node }: { node: Node }) {
  const { Icon } = node;
  return (
    <div
      className="absolute"
      style={{
        left: `${node.x}%`,
        top: `${node.y}%`,
        width: `${node.size}%`,
        height: `${node.size}%`,
        translate: '-50% -50%',
      }}
    >
      <div
        data-g-float=""
        style={{ '--g-float': node.float, '--g-delay': node.delay } as React.CSSProperties}
        className="v-node size-full"
      >
        <Icon strokeWidth={1.5} absoluteStrokeWidth />
      </div>
    </div>
  );
}

/**
 * Solutions hero piece: the verticals as large thin-stroke icons floating in a cluster, joined by
 * currents with travelling drops. With `active` (a vertical's page) it becomes that vertical's
 * emblem: one large icon inside a turning dashed ring, the mockup goes in front. Decorative.
 */
export function VerticalsGraphic({ active, className }: VerticalsGraphicProps) {
  if (active) {
    const Icon = EMBLEM[active];
    return (
      <div aria-hidden="true" data-scene="" className={cn('hero-graphic', className)}>
        <svg viewBox="0 0 400 400" fill="none" focusable="false" className="absolute inset-0 size-full overflow-visible">
          <circle
            cx="200"
            cy="200"
            r="190"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="1 10"
            data-g-spin=""
            style={{ '--g-spin': '120s' } as React.CSSProperties}
            className="stroke-fg-muted/60"
          />
          <circle cx="200" cy="200" r="160" strokeWidth="1" className="stroke-fg-muted/30" />
          <g data-g-spin="" style={{ '--g-spin': '28s' } as React.CSSProperties}>
            <circle cx="360" cy="200" r="11" className="fill-teal/20" />
            <circle cx="360" cy="200" r="5" className="fill-teal" />
            <circle cx="40" cy="200" r="4" className="fill-teal/80" />
          </g>
        </svg>
        <div className="absolute inset-[14%]">
          <div data-g-float="" data-active="" className="v-node size-full">
            <Icon strokeWidth={1.5} absoluteStrokeWidth />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden="true" data-scene="" className={cn('hero-graphic', className)}>
      <Currents
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid meet"
        paths={CLUSTER_CURRENTS}
        className="absolute inset-0 size-full"
      />
      {CLUSTER.map((node) => (
        <Disc key={`${node.slug}-${node.size}`} node={node} />
      ))}
    </div>
  );
}
