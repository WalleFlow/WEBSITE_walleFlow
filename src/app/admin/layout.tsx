import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import { ZodJitless } from '@/components/security/ZodJitless';
import { adminMessages } from '@/lib/admin/messages';
import { lato } from '@/styles/fonts';
import '@/styles/globals.css';
import '@/styles/admin.css';

const { common } = adminMessages;

export const metadata: Metadata = {
  title: { default: common.appTitle, template: common.titleTemplate },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'same-origin',
};

export const viewport: Viewport = {
  themeColor: '#F5F2EA',
  colorScheme: 'light',
};

/** Root layout of the admin: Spanish, noindex, no Lenis, no glass (docs/02, docs/04). */
export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  // Per-request render so the CSP nonce reaches Next's scripts (D-130).
  await connection();
  return (
    <html lang="es" data-admin="" className={lato.variable}>
      <body data-surface="cream" className="min-h-dvh bg-cream text-ink antialiased">
        <ZodJitless />
        {children}
      </body>
    </html>
  );
}
