import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import { ZodJitless } from '@/components/security/ZodJitless';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { settings } from '@/content/defaults';
import { resolveLocale } from '@/lib/i18n/locale';
import { routing } from '@/lib/i18n/routing';
import { lato, latoItalic } from '@/styles/fonts';
import '@/styles/globals.css';

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: settings.siteName, template: `%s | ${settings.siteName}` },
};

export const viewport: Viewport = {
  themeColor: '#0B4740',
  colorScheme: 'dark',
};

export default async function RootLayout({ children, params }: LocaleLayoutProps) {
  // Nonce-based CSP (D-130): every page renders per request so Next can stamp the proxy's nonce
  // on its scripts. Content stays in the tagged fetch cache (src/lib/supabase/public.ts), so a
  // warm request does not query Supabase.
  await connection();
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  return (
    <html lang={locale} className={`${lato.variable} ${latoItalic.variable}`}>
      <body data-surface="forest">
        {/* Client islands receive their strings as props, so no message catalog is shipped to
            the browser. A client component that needs useTranslations gets its own provider
            with only its namespace (see docs/DECISIONS.md). */}
        <ZodJitless />
        <NextIntlClientProvider messages={null}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
