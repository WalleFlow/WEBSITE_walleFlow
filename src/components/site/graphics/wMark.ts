/**
 * Geometry of the Walle "W" mark (brand/logo/walle-logo-blanco.svg), split into its three strokes
 * so graphics can move them one by one. The paths are in the logo's original units: draw them
 * inside `W_MARK_VIEWBOX` with `transform={W_MARK_TRANSFORM}`.
 */
export const W_MARK_VIEWBOX = '0 0 533 359';
export const W_MARK_TRANSFORM = 'translate(0 359) scale(0.1 -0.1)';

export const W_MARK_STROKES = [
  // Left stroke with the thin inner diagonal (the "V").
  'M25 3560 c-1 -3 115 -399 260 -880 206 -687 700 -2339 782 -2612 l14 -48 539 0 539 0 12 43 c6 23 91 337 189 698 l178 655 -68 250 c-37 137 -138 508 -224 824 -87 316 -159 581 -162 589 -10 29 10 106 -232 -914 -55 -231 -106 -446 -113 -477 -7 -32 -15 -58 -18 -58 -5 0 -187 675 -456 1690 l-62 235 -159 2 c-359 6 -1016 8 -1019 3z',
  // Middle parallelogram.
  'M2130 3548 c0 -6 38 -149 85 -317 46 -168 140 -511 209 -761 68 -250 239 -873 379 -1385 141 -511 263 -960 273 -997 l18 -68 496 -2 c552 -3 630 -1 630 15 0 6 -43 180 -96 386 -53 207 -150 585 -216 841 -65 256 -220 861 -344 1345 -124 484 -230 897 -235 918 l-10 37 -594 0 c-449 0 -595 -3 -595 -12z',
  // Right stroke, rising.
  'M4052 2822 l-182 -737 69 -270 c83 -323 256 -1005 341 -1345 34 -135 65 -249 70 -253 4 -4 33 83 65 195 31 112 246 861 476 1666 231 805 419 1467 419 1473 0 5 -210 9 -537 9 l-538 0 -183 -738z',
] as const;
