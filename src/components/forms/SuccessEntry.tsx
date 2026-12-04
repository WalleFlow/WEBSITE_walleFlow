'use client';

import { Check } from 'lucide-react';
import { m } from 'motion/react';
import { useEffect, useRef } from 'react';
import { easeIos, reducedFade, springs } from '@/components/motion/springs';
import { useReducedMotionPreference } from '@/components/motion/useReducedMotionPreference';

interface SuccessEntryProps {
  title: string;
  message: string;
}

/**
 * "Entry settled": the request is recorded like a ledger entry. A thin line draws down, a node
 * on it fills teal (the money colour) with a single soft halo, then the confirmation appears.
 * Reduced motion: final state with a short fade. Focus moves here so it is announced and seen.
 */
export function SuccessEntry({ title, message }: SuccessEntryProps) {
  const reduced = useReducedMotionPreference();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    // The form collapses into this shorter panel: bring it below the floating nav, after layout.
    const frame = requestAnimationFrame(() => {
      const rect = element.getBoundingClientRect();
      const navOffset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-offset')) || 96;
      if (rect.top >= navOffset && rect.bottom <= window.innerHeight) return;
      window.scrollTo({
        top: Math.max(0, rect.top + window.scrollY - navOffset - 24),
        behavior: reduced ? 'auto' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(frame);
    // Only on mount: the panel replaces the form once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fade = (delay: number) =>
    reduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: reducedFade }
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, ease: easeIos, delay },
        };

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-testid="lead-success"
      className="grid grid-cols-[2rem_1fr] gap-x-5 outline-none sm:gap-x-7"
    >
      <div aria-hidden="true" className="relative flex justify-center">
        {/* The ledger line. */}
        <m.span
          className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 origin-top bg-[color-mix(in_oklab,var(--color-forest)_16%,transparent)]"
          initial={reduced ? { opacity: 0 } : { scaleY: 0 }}
          animate={reduced ? { opacity: 1 } : { scaleY: 1 }}
          transition={reduced ? reducedFade : { duration: 0.6, ease: easeIos }}
        />
        {/* The node: an outlined ring that fills teal when the entry settles. */}
        <span className="relative mt-1 grid size-8 place-items-center rounded-full bg-white shadow-[inset_0_0_0_1.5px_var(--color-teal)]">
          {reduced ? null : (
            <m.span
              className="absolute inset-0 rounded-full bg-teal"
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: 2.4, opacity: [0, 0.35, 0] }}
              transition={{ duration: 0.9, ease: 'easeOut', delay: 0.5 }}
            />
          )}
          <m.span
            className="absolute inset-0 grid place-items-center rounded-full bg-teal"
            initial={reduced ? { opacity: 0 } : { scale: 0 }}
            animate={reduced ? { opacity: 1 } : { scale: 1 }}
            transition={reduced ? reducedFade : { ...springs.ui, delay: 0.42 }}
          >
            <Check className="size-4 text-ink" strokeWidth={3} />
          </m.span>
        </span>
      </div>
      <div className="pt-0.5 pb-10 sm:pb-12">
        <m.p className="text-h3 text-ink" {...fade(0.62)}>
          {title}
        </m.p>
        <m.p className="mt-3 max-w-lead text-lead text-ink" {...fade(0.72)}>
          {message}
        </m.p>
      </div>
    </div>
  );
}
