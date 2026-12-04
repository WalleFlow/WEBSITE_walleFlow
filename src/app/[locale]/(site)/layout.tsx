import { setRequestLocale } from 'next-intl/server';
import { SiteFrame } from '@/components/site/SiteFrame';
import { resolveLocale } from '@/lib/i18n/locale';

interface SiteLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/** Public site: skip link, floating nav, <main id="main">, footer. Pages render inside main. */
export default async function SiteLayout({ children, params }: SiteLayoutProps) {
  // Layouts render in parallel with pages: set the locale here too to stay static.
  setRequestLocale(resolveLocale((await params).locale));
  return <SiteFrame>{children}</SiteFrame>;
}
