import { setRequestLocale } from 'next-intl/server';
import { SiteConsent } from '@/components/consent/SiteConsent';
import { resolveLocale } from '@/lib/i18n/locale';

interface CampaignLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Campaign landings (docs/05): no site nav, no footer, no Lenis, no Motion. Only the page and the
 * consent + measurement layer (banner, preferences, TrackingScripts).
 */
export default async function CampaignLayout({ children, params }: CampaignLayoutProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);
  return (
    <>
      {children}
      <SiteConsent locale={locale} />
    </>
  );
}
