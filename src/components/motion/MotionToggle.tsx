'use client';

import { Pause, Play } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';

const EVENT = 'walle:motion';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function isPaused(): boolean {
  return document.documentElement.dataset.motion === 'paused';
}

function toggle(): void {
  const root = document.documentElement;
  if (isPaused()) delete root.dataset.motion;
  else root.dataset.motion = 'paused';
  window.dispatchEvent(new Event(EVENT));
}

interface MotionToggleProps {
  /** Accessible names, passed as props: no message catalog is shipped to the browser. */
  pauseLabel: string;
  playLabel: string;
  /** Shows the label next to the icon (footer). Icon-only otherwise (hero scene). */
  withLabel?: boolean;
  className?: string;
}

/**
 * Pauses and resumes every looping scene of the site (WCAG 2.2.2: the loops run for more than
 * five seconds). The state lives on <html data-motion="paused"> (motion.css), so every instance
 * and every scene follow it; it lasts until the next full page load. Hidden with reduced motion,
 * where nothing loops.
 */
export function MotionToggle({
  pauseLabel,
  playLabel,
  withLabel = false,
  className,
}: MotionToggleProps) {
  const paused = useSyncExternalStore(subscribe, isPaused, () => false);
  const label = paused ? playLabel : pauseLabel;
  const Icon = paused ? Play : Pause;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={withLabel ? undefined : label}
      className={cn(
        'items-center justify-center text-fg-muted transition-colors duration-200 hover:text-fg-strong motion-reduce:hidden',
        withLabel
          ? 'inline-flex min-h-11 gap-2 text-base'
          : 'inline-flex size-8 rounded-full border border-hairline',
        className,
      )}
    >
      <Icon aria-hidden="true" focusable="false" className="size-3.5" strokeWidth={2.25} />
      {withLabel ? <span className="link-underline">{label}</span> : null}
    </button>
  );
}
