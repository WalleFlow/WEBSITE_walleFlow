'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ConsentChoice } from '@/lib/tracking/consent';
import { closePreferences, saveConsent } from './consentStore';
import type { ConsentStrings } from './strings';
import { useConsent } from './useConsent';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface SwitchRowProps {
  id: string;
  name: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  note?: string;
  onChange?: (value: boolean) => void;
}

function SwitchRow({ id, name, description, checked, disabled, note, onChange }: SwitchRowProps) {
  const descriptionId = `${id}-description`;
  return (
    <div className="flex items-start justify-between gap-6 border-t border-hairline py-5">
      <div className="min-w-0">
        <label htmlFor={id} className="text-[1.0625rem] font-bold text-fg-strong">
          {name}
        </label>
        <p id={descriptionId} className="mt-1 text-small text-fg">
          {description}
          {note ? <span className="mt-1 block text-fg-strong">{note}</span> : null}
        </p>
      </div>
      {/* Native checkbox exposed as a switch: keyboard (Space), label and state for free. */}
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          aria-describedby={descriptionId}
          onChange={(event) => onChange?.(event.target.checked)}
          className="peer h-8 w-[3.25rem] cursor-pointer appearance-none rounded-pill border border-[rgb(255_255_255/0.22)] bg-[rgb(0_0_0/0.22)] transition-[background-color,border-color] duration-200 checked:border-teal checked:bg-teal disabled:cursor-not-allowed disabled:opacity-60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-1 size-6 rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.3)] transition-[translate] duration-(--duration-spring-ui) ease-(--ease-spring-ui) peer-checked:translate-x-5"
        />
      </span>
    </div>
  );
}

/**
 * Preferences: a native modal <dialog> presented as a glass bottom sheet (docs/02). Focus is
 * trapped (Tab cycles inside; showModal makes the page inert), Esc closes, focus returns to the
 * element that opened it. GPC locks marketing off and says why.
 */
export function PreferencesSheet({ strings }: { strings: ConsentStrings }) {
  const consent = useConsent();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const open = consent.preferencesOpen;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Native close (Esc, backdrop, close button) → store; then give focus back. Bound as a React
  // prop so it exists from the dialog's first render (the dialog mounts once the store is ready).
  const onClose = () => {
    closePreferences();
    const target = opener.current;
    opener.current = null;
    // The banner unmounts while the sheet is open (so the remembered opener is <body> or a removed
    // node) and its "Choose" button is a new node once it comes back: wait for that render and
    // focus the banner's opener instead of losing focus.
    const restore = (frames: number) => {
      const next =
        target?.isConnected && target !== document.body
          ? target
          : document.querySelector<HTMLElement>('[data-consent-opener]');
      if (next) next.focus();
      else if (frames > 0) requestAnimationFrame(() => restore(frames - 1));
    };
    requestAnimationFrame(() => restore(30));
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const nodes = Array.from(
      sheetRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
    ).filter((node) => node.offsetParent !== null);
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!consent.ready) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-scroll-lock=""
      data-testid="consent-preferences"
      onKeyDown={onKeyDown}
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-[color-mix(in_oklab,var(--color-forest-abyss)_55%,transparent)] backdrop:backdrop-blur-[4px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      {open ? (
        <PreferencesBody
          strings={strings}
          initial={consent.choice}
          gpc={consent.gpc}
          titleId={titleId}
          sheetRef={sheetRef}
          onClose={() => dialogRef.current?.close()}
        />
      ) : null}
    </dialog>
  );
}

interface PreferencesBodyProps {
  strings: ConsentStrings;
  initial: ConsentChoice;
  gpc: boolean;
  titleId: string;
  sheetRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
}

/** Mounted only while open, so the draft always starts from the current choice. */
function PreferencesBody({
  strings,
  initial,
  gpc,
  titleId,
  sheetRef,
  onClose,
}: PreferencesBodyProps) {
  const [draft, setDraft] = useState<ConsentChoice>(initial);
  const idPrefix = useId();
  const { categories, preferences } = strings;
  return (
    <div
      ref={sheetRef}
      data-surface="forest"
      className={
        'absolute inset-x-0 bottom-0 mx-auto max-h-[92dvh] w-full max-w-[36rem] overflow-y-auto overscroll-contain rounded-t-glass glass squircle ' +
        'px-6 pt-6 pb-[max(env(safe-area-inset-bottom),24px)] [--glass-alpha:92%] sm:bottom-4 sm:rounded-glass sm:px-8 ' +
        'transition-[translate,opacity] duration-(--duration-spring-sheet) ease-(--ease-spring-sheet) starting:translate-y-10 starting:opacity-0 motion-reduce:starting:translate-y-0'
      }
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-h3 text-fg-strong">
          {preferences.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={preferences.close}
          className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-pill text-fg-strong transition-colors duration-200 hover:bg-[rgb(255_255_255/0.08)]"
        >
          <span aria-hidden="true" className="relative block size-4">
            <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 rotate-45 rounded-pill bg-current" />
            <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 -rotate-45 rounded-pill bg-current" />
          </span>
        </button>
      </div>
      <p className="mt-2 text-small text-fg">
        {strings.banner.body}{' '}
        <a
          href={preferences.policyHref}
          className="font-bold text-fg-strong underline underline-offset-[0.2em]"
        >
          {preferences.policy}
        </a>
      </p>

      <form
        method="dialog"
        className="mt-5"
        onSubmit={(event) => {
          event.preventDefault();
          saveConsent(draft);
        }}
      >
        <SwitchRow
          id={`${idPrefix}-necessary`}
          name={categories.necessary.name}
          description={categories.necessary.description}
          note={preferences.alwaysActive}
          checked
          disabled
        />
        <SwitchRow
          id={`${idPrefix}-analytics`}
          name={categories.analytics.name}
          description={categories.analytics.description}
          checked={draft.analytics}
          onChange={(analytics) => setDraft((current) => ({ ...current, analytics }))}
        />
        <SwitchRow
          id={`${idPrefix}-marketing`}
          name={categories.marketing.name}
          description={categories.marketing.description}
          checked={gpc ? false : draft.marketing}
          disabled={gpc}
          note={gpc ? preferences.gpc : undefined}
          onChange={(marketing) => setDraft((current) => ({ ...current, marketing }))}
        />
        <div className="border-t border-hairline pt-5">
          <button
            type="submit"
            className="inline-flex h-13 w-full items-center justify-center rounded-pill bg-(--btn-primary-bg) px-7 text-[1.0625rem] font-bold text-(--btn-primary-fg) shadow-[inset_0_1px_0_rgb(255_255_255/0.28)] transition-[scale] duration-(--duration-spring-ui) ease-(--ease-spring-ui) active:scale-97 sm:w-auto"
          >
            {preferences.save}
          </button>
        </div>
      </form>
    </div>
  );
}
