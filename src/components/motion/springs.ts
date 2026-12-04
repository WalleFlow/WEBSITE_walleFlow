/**
 * Motion presets (docs/02-diseno.md · Movimiento). CSS twins live in globals.css as
 * --ease-spring-ui / --ease-spring-sheet (sampled from these same values) and --ease-ios.
 */
export const springs = {
  /** Interface: nav, switches, buttons, accordions. */
  ui: { type: 'spring', stiffness: 380, damping: 34, mass: 0.9 },
  /** Sheets and modal surfaces. */
  sheet: { type: 'spring', stiffness: 260, damping: 30 },
} as const;

/** Non-elastic iOS sheet curve, for 240–480 ms transitions. */
export const easeIos = [0.32, 0.72, 0, 1] as const;

/** Reduced motion: final states with a short fade, never longer than 150 ms. */
export const reducedFade = { duration: 0.12, ease: 'linear' } as const;

/** The same springs as options for useSpring() (motion values). */
export const springOptions = {
  ui: { stiffness: 380, damping: 34, mass: 0.9 },
  sheet: { stiffness: 260, damping: 30 },
} as const;
