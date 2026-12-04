'use client';

import { ctaAttributes } from '@/lib/tracking/cta';
import { LazyMotion, m, useDragControls, type PanInfo } from 'motion/react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { easeIos, reducedFade, springs } from '@/components/motion/springs';
import { useReducedMotionPreference } from '@/components/motion/useReducedMotionPreference';
import { cn } from '@/lib/cn';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { Wordmark } from './graphics/Wordmark';
import { LangSwitch, type LangSwitchLabels } from './LangSwitch';
import { linkState, type LinkItem } from './navItems';

const loadDomMax = () => import('@/components/motion/features').then((mod) => mod.domMax);

export interface MobileMenuLabels {
  open: string;
  close: string;
  title: string;
  navLabel: string;
  cta: string;
  betaNote: string;
  /** Accessible name of the home link in the sheet ("Walle"). */
  home: string;
  /** The letters after the mark in the lockup ("alle"). */
  logoTail: string;
}

interface MobileMenuProps {
  items: readonly LinkItem[];
  labels: MobileMenuLabels;
  langLabels: LangSwitchLabels;
  className?: string;
}

const DISMISS_DISTANCE = 120; // px
const DISMISS_VELOCITY = 500; // px/s

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Mobile menu: a native modal <dialog> (top layer, inert background, Esc) presented as a glass
 * bottom sheet. Opens with the sheet spring, closes with the iOS curve, can be dragged down to
 * dismiss. Drag support (domMax) is fetched the first time the menu button is touched.
 */
export function MobileMenu({ items, labels, langLabels, className }: MobileMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>('closed');
  const open = phase === 'open';
  const [wantFeatures, setWantFeatures] = useState(false);
  const [offscreen, setOffscreen] = useState(1000);
  const reduced = useReducedMotionPreference();
  const dragControls = useDragControls();
  const pathname = usePathname();
  const dialogId = useId();

  const show = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setWantFeatures(true);
    setOffscreen(window.innerHeight);
    dialog.showModal();
    setPhase('open');
  };

  const requestClose = useCallback(() => {
    setPhase((current) => (current === 'open' ? 'closing' : current));
  }, []);

  const finishClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    buttonRef.current?.focus();
  }, []);

  // Esc: animate out instead of the abrupt native close.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCancel = (event: Event) => {
      event.preventDefault();
      requestClose();
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [requestClose]);

  // Keep Tab cycling inside the sheet (showModal alone lets focus reach the browser chrome).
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

  const onDragEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.y > DISMISS_DISTANCE || info.velocity.y > DISMISS_VELOCITY) requestClose();
  };

  const onSheetSettled = () => {
    if (phase !== 'closing') return;
    setPhase('closed');
    finishClose();
  };

  const sheetTransition = reduced ? reducedFade : open ? springs.sheet : { duration: 0.32, ease: easeIos };

  const sheet = (
    <>
    <m.div
      aria-hidden="true"
      className="absolute inset-0 bg-[color-mix(in_oklab,var(--color-forest-abyss)_60%,transparent)] backdrop-blur-[6px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: open ? 1 : 0 }}
      transition={reduced ? reducedFade : { duration: 0.32, ease: easeIos }}
      onClick={requestClose}
    />
    <m.div
      ref={sheetRef}
      className={
        'glass squircle absolute inset-x-0 bottom-0 mx-auto flex h-[92dvh] max-w-160 flex-col rounded-t-glass border-b-0 ' +
        'pb-[max(env(safe-area-inset-bottom),24px)] [--glass-alpha:72%] [--glass-blur:28px]'
      }
      initial={reduced ? { opacity: 0 } : { y: offscreen }}
      animate={
        reduced ? { opacity: open ? 1 : 0, y: 0 } : { y: open ? 0 : offscreen, opacity: 1 }
      }
      transition={sheetTransition}
      onAnimationComplete={onSheetSettled}
      drag={reduced ? false : 'y'}
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.9 }}
      onDragEnd={onDragEnd}
    >
      {/* Drag handle area: grabber + header. */}
      <div
        className="relative shrink-0 touch-none px-gutter pt-2"
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest('button')) return;
          dragControls.start(event);
        }}
      >
        <span
          aria-hidden="true"
          className="mx-auto block h-[5px] w-9 rounded-pill bg-[rgb(255_255_255/0.28)]"
        />
        <div className="mt-2 flex items-center justify-between">
          <Link
            href="/"
            onClick={requestClose}
            className="inline-flex min-h-11 items-center rounded-pill text-[1.625rem] text-fg-strong"
          >
            <span className="sr-only">{labels.home}</span>
            <Wordmark tail={labels.logoTail} />
          </Link>
          <button
            type="button"
            onClick={requestClose}
            aria-label={labels.close}
            className="relative -mr-2 flex size-11 items-center justify-center rounded-pill text-fg-strong transition-colors duration-200 hover:bg-[rgb(255_255_255/0.08)]"
          >
            <span aria-hidden="true" className="relative block size-4">
              <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 rotate-45 rounded-pill bg-current" />
              <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 -rotate-45 rounded-pill bg-current" />
            </span>
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-gutter">
        <nav aria-label={labels.navLabel} className="pt-[clamp(8px,3dvh,32px)]">
          <ul className="flex flex-col">
            {items.map((item) => {
              const state = linkState(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={state}
                    onClick={requestClose}
                    {...(item.href === '/contact' ? ctaAttributes('contact', 'nav_mobile_list') : {})}
                    className={cn(
                      'flex min-h-14 items-center text-[2rem] leading-[1.1] font-black tracking-[-0.025em] transition-colors duration-200',
                      state ? 'text-fg-strong' : 'text-fg hover:text-fg-strong',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-5 pt-10">
          <LangSwitch labels={langLabels} className="self-start" />
          <Link
            href="/contact"
            {...ctaAttributes('request_access', 'nav_mobile')}
            onClick={requestClose}
            className="flex h-13 w-full items-center justify-center rounded-pill bg-(--btn-primary-bg) text-[1.0625rem] font-bold text-(--btn-primary-fg) shadow-[inset_0_1px_0_rgb(255_255_255/0.28)] transition-[scale] duration-(--duration-spring-ui) ease-(--ease-spring-ui) active:scale-97"
          >
            {labels.cta}
          </Link>
          <p className="text-base text-fg-muted">{labels.betaNote}</p>
        </div>
      </div>
    </m.div>
    </>
  );

  return (
    <div className={className}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={labels.open}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onPointerEnter={() => setWantFeatures(true)}
        onFocus={() => setWantFeatures(true)}
        onClick={show}
        className="group relative flex size-11 items-center justify-center rounded-pill text-fg-strong transition-colors duration-200 hover:bg-[rgb(255_255_255/0.08)]"
      >
        <span aria-hidden="true" className="relative block h-3 w-5">
          <span
            className={cn(
              'absolute inset-x-0 top-0 h-[1.5px] rounded-pill bg-current',
            )}
          />
          <span
            className={cn(
              'absolute inset-x-0 bottom-0 h-[1.5px] rounded-pill bg-current',
            )}
          />
        </span>
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-label={labels.title}
        data-scroll-lock=""
        data-lenis-prevent=""
        onKeyDown={onKeyDown}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-fg backdrop:bg-transparent"
      >
        {wantFeatures ? <LazyMotion features={loadDomMax}>{sheet}</LazyMotion> : sheet}
      </dialog>
    </div>
  );
}
