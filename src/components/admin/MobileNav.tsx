'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import {
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

/** Same breakpoint as Tailwind's `lg`: from here on the sidebar is always visible. */
const DESKTOP_QUERY = '(width >= 64rem)';
const OPEN_MS = 240;
const CLOSE_MS = 180;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Fades the dialog's ::backdrop; browsers without pseudo-element animations simply skip it. */
function fadeBackdrop(dialog: HTMLDialogElement, from: number, to: number, duration: number): void {
  try {
    dialog.animate([{ opacity: from }, { opacity: to }], {
      duration,
      pseudoElement: '::backdrop',
      fill: 'forwards',
    });
  } catch {
    // Not supported: the backdrop appears without a fade.
  }
}

/**
 * Below `lg` the sidebar lives in a drawer: a native modal <dialog>, so focus stays inside,
 * Escape closes it and the page behind is inert. The slide runs on the compositor (Web
 * Animations, transform only), so it stays smooth while the page locks its scroll. Focus lands
 * on the panel itself, not on the first button, so touch users do not get a focus ring.
 */
export function MobileNav({
  brand,
  menuLabel,
  closeLabel,
  children,
}: {
  brand: ReactNode;
  menuLabel: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const [open, setOpen] = useState(false);
  const id = useId();
  const pathname = usePathname();

  function close(animated: boolean) {
    const element = dialog.current;
    if (!element?.open || closing.current) return;
    if (!animated || prefersReducedMotion()) {
      element.close();
      return;
    }
    closing.current = true;
    // Closing while it is still sliding in: leave from where the panel is now, without a jump.
    const from = getComputedStyle(element).transform;
    element.getAnimations().forEach((animation) => animation.cancel());
    const slide = element.animate(
      [{ transform: from === 'none' ? 'translateX(0)' : from }, { transform: 'translateX(-100%)' }],
      {
        duration: CLOSE_MS,
        easing: EASE_IN,
        fill: 'forwards',
      },
    );
    fadeBackdrop(element, 1, 0, CLOSE_MS);
    slide.finished.catch(() => undefined).finally(() => element.close());
  }

  function show() {
    const element = dialog.current;
    if (!element || element.open) return;
    element.showModal();
    panel.current?.focus({ preventScroll: true });
    document.documentElement.dataset.drawer = 'open';
    setOpen(true);
    if (prefersReducedMotion()) return;
    element.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], {
      duration: OPEN_MS,
      easing: EASE_OUT,
    });
    fadeBackdrop(element, 0, 1, OPEN_MS);
  }

  // Runs however the dialog closed (button, Escape, backdrop, route change).
  function onClosed() {
    closing.current = false;
    delete document.documentElement.dataset.drawer;
    dialog.current?.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    setOpen(false);
  }

  // Escape: animate out instead of the instant native close.
  function onCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    close(true);
  }

  // A route change means a link inside was followed: close at once, the new page is already there.
  useEffect(() => {
    close(false);
  }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (desktop.matches) close(false);
    };
    desktop.addEventListener('change', onChange);
    return () => {
      desktop.removeEventListener('change', onChange);
      delete document.documentElement.dataset.drawer;
    };
  }, []);

  function onDialogClick(event: MouseEvent<HTMLDialogElement>) {
    // The panel fills the dialog box, so a click whose target is the dialog itself hit the backdrop.
    if (event.target === event.currentTarget) return close(true);
    // A link to the current page does not change the route: close here too. Links that open
    // elsewhere (new tab, modifier click) leave the drawer as it was.
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    const elsewhere =
      link?.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (link && !elsewhere) close(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        className="inline-flex h-11 items-center gap-2 rounded-[9px] border border-white/15 px-3.5 text-[0.875rem] font-bold text-white transition-colors duration-150 hover:bg-white/[0.06] active:bg-white/[0.1]"
      >
        <Menu aria-hidden className="size-5" />
        {menuLabel}
      </button>
      {/* Clicks are a pointer convenience (backdrop, links); Escape and the close button cover the keyboard. */}
      <dialog
        ref={dialog}
        id={id}
        aria-label={menuLabel}
        data-surface="forest"
        onClose={onClosed}
        onCancel={onCancel}
        onClick={onDialogClick}
        className="admin-drawer admin-sidebar"
      >
        <div
          ref={panel}
          tabIndex={-1}
          className="flex min-h-full flex-col gap-6 px-3 py-4 outline-none"
        >
          <div className="flex items-center justify-between pl-2.5 text-white">
            {brand}
            <button
              type="button"
              onClick={() => close(true)}
              aria-label={closeLabel}
              className="grid size-11 place-items-center rounded-[9px] text-mist/85 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white active:bg-white/[0.1]"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
