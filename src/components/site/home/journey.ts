/** Shared constants of the settlement journey (server markup and the HomeMotion island). */
export const NODE_KEYS = ['tap', 'approved', 'converted', 'settled'] as const;
export type NodeKey = (typeof NODE_KEYS)[number];

/** The node each step hangs from in the vertical (unpinned) layout. */
export const STEP_NODE: readonly NodeKey[] = ['tap', 'approved', 'settled'];

/** Must match the `pinned` custom variant in globals.css. */
export const PINNED_QUERY =
  '(min-width: 64rem) and (min-height: 43.75rem) and (prefers-reduced-motion: no-preference) and (scripting: enabled)';

/** Where the drop rests while the page scrolls (fraction of the viewport height). */
export const REST = 0.3;
