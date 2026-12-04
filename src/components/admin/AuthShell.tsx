import type { ReactNode } from 'react';
import { adminMessages } from '@/lib/admin/messages';
import { AdminWordmark } from './AdminLogo';

/** Centered card used by login, recovery, password and MFA screens. */
export function AuthShell({ title, lead, children, footer }: { title: string; lead?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] bg-cream">
      <header className="px-6 py-6 text-forest">
        <AdminWordmark suffix={adminMessages.common.brandSuffix} />
      </header>
      <main id="contenido" className="flex items-start justify-center px-4 pt-[6vh] pb-16">
        <div className="w-full max-w-[420px]">
          <div className="rounded-[20px] border border-forest/10 bg-white p-7 shadow-[0_1px_2px_rgb(11_71_64/0.04),0_12px_40px_-24px_rgb(11_71_64/0.35)] sm:p-8">
            <h1 className="text-[1.5rem] leading-tight font-black tracking-[-0.02em] text-ink">{title}</h1>
            {lead ? <p className="mt-1.5 text-[0.9375rem] text-muted">{lead}</p> : null}
            <div className="mt-6">{children}</div>
          </div>
          {footer ? <div className="mt-5 text-center text-[0.875rem] text-muted">{footer}</div> : null}
        </div>
      </main>
      <div />
    </div>
  );
}
