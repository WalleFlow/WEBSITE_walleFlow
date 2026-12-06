'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { type MouseEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

/** Same breakpoint as Tailwind's `lg`: from here on the sidebar is always visible. */
const DESKTOP_QUERY = '(width >= 64rem)';

/**
 * Below `lg` the sidebar lives in a drawer: a native modal <dialog>, so focus stays inside,
 * Escape closes it and the page behind is inert. It closes after following a link, on a
 * backdrop click and when the viewport grows to the desktop layout.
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
  const [open, setOpen] = useState(false);
  const id = useId();
  const pathname = usePathname();

  // A route change means a link inside was followed.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (desktop.matches) dialog.current?.close();
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  function show() {
    dialog.current?.showModal();
    setOpen(true);
  }

  function close() {
    dialog.current?.close();
  }

  function onDialogClick(event: MouseEvent<HTMLDialogElement>) {
    // The panel fills the dialog box, so a click whose target is the dialog itself hit the backdrop.
    if (event.target === event.currentTarget) return close();
    // A link to the current page does not change the route: close here too. Links that open
    // elsewhere (new tab, modifier click) leave the drawer as it was.
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    const elsewhere = link?.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (link && !elsewhere) close();
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        className="inline-flex h-11 items-center gap-2 rounded-[9px] border border-white/15 px-3.5 text-[0.875rem] font-bold text-white transition-colors duration-150 hover:bg-white/[0.06]"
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
        onClose={() => setOpen(false)}
        onClick={onDialogClick}
        className="admin-drawer admin-sidebar"
      >
        <div className="flex min-h-full flex-col gap-6 px-3 py-4">
          <div className="flex items-center justify-between pl-2.5 text-white">
            {brand}
            <button
              type="button"
              onClick={close}
              aria-label={closeLabel}
              className="grid size-11 place-items-center rounded-[9px] text-mist/85 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white"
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
