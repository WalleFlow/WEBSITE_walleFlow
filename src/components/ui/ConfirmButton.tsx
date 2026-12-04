'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Button, type ButtonSize, type ButtonVariant } from './Button';

interface ConfirmButtonProps {
  label: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => Promise<void> | void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
}

/** Button that asks for confirmation in a native modal dialog before acting. */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  variant = 'danger',
  size = 'sm',
  disabled,
}: ConfirmButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      dialog.current?.close();
    }
  }

  return (
    <>
      <Button variant={variant} size={size} disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[min(440px,calc(100vw-32px))] rounded-[16px] border border-forest/15 bg-white p-0 text-ink shadow-[0_20px_60px_-20px_rgb(11_71_64/0.45)] backdrop:bg-ink/40"
      >
        <div className="p-5">
          <h2 id={titleId} className="text-[1.0625rem] font-bold">{title}</h2>
          <div className="mt-2 text-[0.875rem] text-muted">{description}</div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => dialog.current?.close()} disabled={busy}>
              {cancelLabel}
            </Button>
            <Button variant="primary" size="sm" onClick={confirm} disabled={busy} autoFocus>
              {confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
