import { cn } from '@/lib/cn';

interface QrPatternProps {
  /** Seed of the pattern; the same seed always draws the same modules. */
  seed: string;
  className?: string;
}

const SIZE = 21;

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function inFinder(x: number, y: number): boolean {
  const corner = (cx: number, cy: number) => x >= cx && x < cx + 8 && y >= cy && y < cy + 8;
  return corner(0, 0) || corner(SIZE - 8, 0) || corner(0, SIZE - 8);
}

function finderPath(cx: number, cy: number): string {
  // 7x7 ring, 3x3 core.
  return (
    `M${cx} ${cy}h7v7h-7zM${cx + 1} ${cy + 1}v5h5v-5z` + `M${cx + 2} ${cy + 2}h3v3h-3z`
  );
}

/**
 * A decorative, deterministic QR-like pattern. It is not a real code (it cannot be scanned) and
 * is always hidden from assistive technology.
 */
function modulesPath(seed: string): string {
  let state = hash(seed) || 1;
  let modules = '';
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      // xorshift32
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      if (inFinder(x, y)) continue;
      if ((state >>> 0) / 4294967296 < 0.48) modules += `M${x} ${y}h1v1h-1z`;
    }
  }
  return modules;
}

export function QrPattern({ seed, className }: QrPatternProps) {
  const modules = modulesPath(seed);

  return (
    <svg
      viewBox={`-1 -1 ${SIZE + 2} ${SIZE + 2}`}
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      className={cn('block', className)}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d={finderPath(0, 0) + finderPath(SIZE - 7, 0) + finderPath(0, SIZE - 7) + modules}
      />
    </svg>
  );
}
