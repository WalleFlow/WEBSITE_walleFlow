'use client';

import { CalendarDays, Mail, MessageCircle, MessagesSquare, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { ctaAttributes } from '@/lib/tracking/cta';

interface FloatingContactItem {
  key: string;
  href: string;
  label: string;
  external: boolean;
}

interface FloatingContactMenuProps {
  items: FloatingContactItem[];
  openLabel: string;
  closeLabel: string;
}

const icons: Record<string, typeof Mail> = {
  email: Mail,
  whatsapp: MessageCircle,
  booking: CalendarDays,
};

/** Round glass button bottom-right that reveals the contact channels. Esc and outside click close. */
export function FloatingContactMenu({ items, openLabel, closeLabel }: FloatingContactMenuProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div ref={root} className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <ul
        id={listId}
        hidden={!open}
        className="glass flex flex-col gap-1 rounded-glass p-2 text-mist squircle [--glass-alpha:92%]"
      >
        {items.map(({ key, href, label, external }) => {
          const Icon = icons[key] ?? Mail;
          return (
            <li key={key}>
              <a
                href={href}
                data-contact-channel={key}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex min-h-11 items-center gap-3 rounded-pill px-4 text-ui font-bold text-white transition-colors hover:bg-[rgb(255_255_255/0.08)]"
              >
                <Icon aria-hidden="true" className="size-[1.125rem] text-teal" strokeWidth={1.5} />
                {label}
              </a>
            </li>
          );
        })}
      </ul>
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        {...ctaAttributes('floating_contact', 'floating')}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'glass grid size-14 place-items-center rounded-full text-white [--glass-alpha:92%]',
          'transition-[scale] duration-(--duration-spring-ui) ease-(--ease-spring-ui) active:scale-95',
        )}
      >
        {open ? (
          <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
        ) : (
          <MessagesSquare aria-hidden="true" className="size-5" strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}
