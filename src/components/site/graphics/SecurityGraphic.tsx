import { KeyRound, Wallet } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SecurityGraphicProps {
  className?: string;
}

const ORBIT_DROPS = [0, 120, 240] as const;

/**
 * Security hero piece, "your wallet, your keys": the business's wallet at the centre with its key
 * attached, inside a dashed ring that turns slowly while teal drops orbit. Only the ring, the
 * orbit and the key move (rotation), as one `data-scene`. Decorative.
 */
export function SecurityGraphic({ className }: SecurityGraphicProps) {
  return (
    <div aria-hidden="true" data-scene="" className={cn('hero-graphic', className)}>
      <svg viewBox="0 0 400 400" fill="none" focusable="false" className="size-full overflow-visible">
        {/* Outer dashed ring, turning slowly. */}
        <circle
          cx="200"
          cy="200"
          r="188"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="1 10"
          data-g-spin=""
          style={{ '--g-spin': '140s' } as React.CSSProperties}
          className="stroke-fg-muted/60"
        />
        {/* Orbit of the drops. */}
        <circle cx="200" cy="200" r="150" strokeWidth="1" className="stroke-fg-muted/35" />
        <g data-g-spin="" style={{ '--g-spin': '26s' } as React.CSSProperties}>
          {ORBIT_DROPS.map((angle) => (
            <g key={angle} transform={`rotate(${angle} 200 200)`}>
              <circle cx="350" cy="200" r="11" className="fill-teal/20" />
              <circle cx="350" cy="200" r="5" className="fill-teal" />
            </g>
          ))}
        </g>
        <g data-g-spin="back" style={{ '--g-spin': '48s' } as React.CSSProperties}>
          <circle cx="200" cy="12" r="3.5" className="fill-teal/80" />
        </g>

        {/* The wallet the business controls. */}
        <circle cx="200" cy="200" r="104" strokeWidth="1" className="fill-forest-deep stroke-white/12" />
        <Wallet
          x={128}
          y={128}
          size={144}
          strokeWidth={1.5}
          absoluteStrokeWidth
          className="text-white"
        />

        {/* Its key, attached: only the business holds it. */}
        <g data-g-sway="">
          <circle cx="284" cy="270" r="44" strokeWidth="1.5" className="fill-forest stroke-teal" />
          <KeyRound
            x={258}
            y={244}
            size={52}
            strokeWidth={1.5}
            absoluteStrokeWidth
            className="text-teal"
          />
        </g>
      </svg>
    </div>
  );
}
