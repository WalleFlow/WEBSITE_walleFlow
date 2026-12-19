import { cn } from '@/lib/cn';
import { Currents } from './Currents';
import { WAssemble } from './WAssemble';

interface AboutGraphicProps {
  className?: string;
}

/** Currents sweeping under the mark, in the 400 × 400 stage. */
const ABOUT_CURRENTS = [
  'M-20 300 C 70 300 120 336 200 336 C 280 336 330 290 420 280',
  'M-20 96 C 60 70 130 60 200 62 C 290 64 340 110 420 122',
  'M-20 212 C 40 220 70 238 104 240',
  'M296 158 C 340 150 380 160 420 168',
] as const;

/**
 * About hero piece: the "W" assembling at a large size inside the dotted ring of the Walle node,
 * with currents flowing around it. Decorative.
 */
export function AboutGraphic({ className }: AboutGraphicProps) {
  return (
    <div aria-hidden="true" className={cn('hero-graphic', className)}>
      <Currents
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid meet"
        paths={ABOUT_CURRENTS}
        className="currents-fade absolute inset-0 size-full"
      />
      <svg
        viewBox="0 0 400 400"
        fill="none"
        focusable="false"
        data-scene=""
        className="absolute inset-0 size-full overflow-visible"
      >
        <circle
          cx="200"
          cy="200"
          r="128"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="1 9"
          data-g-spin=""
          style={{ '--g-spin': '120s' } as React.CSSProperties}
          className="stroke-fg-muted/70"
        />
        <circle cx="200" cy="200" r="112" strokeWidth="1" className="fill-forest-deep stroke-white/10" />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <WAssemble className="w-[42%] translate-x-[1%] text-white" />
      </div>
    </div>
  );
}
