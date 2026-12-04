'use client';

import { useId } from 'react';
import { acceptAllConsent, openPreferences, rejectAllConsent } from './consentStore';
import type { ConsentStrings } from './strings';
import { useConsent } from './useConsent';

/** Accept and reject share one style: equal weight (docs/02 · ConsentBanner). */
export const consentChoiceButton =
  'inline-flex min-h-11 flex-1 items-center justify-center rounded-pill border border-[rgb(255_255_255/0.22)] ' +
  'bg-[rgb(255_255_255/0.1)] px-5 text-ui font-bold whitespace-nowrap text-fg-strong ' +
  'shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] transition-[scale,background-color] ' +
  'duration-(--duration-spring-ui) ease-(--ease-spring-ui) hover:bg-[rgb(255_255_255/0.16)] active:scale-97';

/**
 * Compact glass sheet at the bottom of the viewport. It does not block reading: no backdrop, no
 * scroll lock, no focus theft. Appears after hydration (fixed, so no layout shift) and only when
 * a choice is needed.
 */
export function ConsentBanner({ strings }: { strings: ConsentStrings }) {
  const consent = useConsent();
  const titleId = useId();
  if (!consent.ready || !consent.showBanner || consent.preferencesOpen) return null;

  return (
    <section
      aria-labelledby={titleId}
      data-surface="forest"
      data-testid="consent-banner"
      className={
        'fixed inset-x-[max(12px,env(safe-area-inset-left))] bottom-[max(12px,env(safe-area-inset-bottom))] z-60 glass squircle ' +
        'mx-auto max-w-[34rem] rounded-glass p-5 [--glass-alpha:92%] sm:inset-x-auto sm:left-[clamp(16px,3vw,40px)] sm:p-6 ' +
        // Slides in from below the viewport; no opacity fade, so the text is never rendered at
        // low contrast (axe, screenshots) while it enters.
        'transition-[translate] duration-(--duration-spring-sheet) ease-(--ease-spring-sheet) ' +
        'starting:translate-y-[calc(100%+32px)] motion-reduce:starting:translate-y-0'
      }
    >
      <h2 id={titleId} className="text-[1.0625rem] leading-snug font-bold text-fg-strong">
        {strings.banner.title}
      </h2>
      <p className="mt-1.5 text-small text-fg">{strings.banner.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button type="button" className={consentChoiceButton} onClick={acceptAllConsent}>
          {strings.banner.acceptAll}
        </button>
        <button type="button" className={consentChoiceButton} onClick={rejectAllConsent}>
          {strings.banner.reject}
        </button>
        <button
          type="button"
          onClick={openPreferences}
          aria-haspopup="dialog"
          data-consent-opener=""
          className="inline-flex min-h-11 items-center px-2 text-ui font-bold text-fg-strong underline decoration-[rgb(255_255_255/0.35)] underline-offset-[0.25em] transition-[text-decoration-color] hover:decoration-current"
        >
          {strings.banner.choose}
        </button>
      </div>
    </section>
  );
}
