'use client';

import { z } from 'zod';

/*
 * zod 4 probes `new Function("")` the first time it compiles an object schema, to decide whether
 * it may JIT its parsers. Under the enforced CSP (no 'unsafe-eval', D-130) the probe is caught by
 * zod but still fires a `securitypolicyviolation` (script-src eval) on every page. Declaring the
 * browser jitless skips the probe; parsing stays correct (the interpreted path), and the payloads
 * parsed on the client are tiny. Evaluated when the root layout's client references load, i.e.
 * before any island parses anything.
 */
z.config({ jitless: true });

/** Mounted once per root layout so this module is always part of the client graph. */
export function ZodJitless() {
  return null;
}
