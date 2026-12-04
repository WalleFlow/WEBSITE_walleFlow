import { getLocale, getTranslations } from 'next-intl/server';
import { getSettings } from '@/lib/content';
import { whatsappUrl } from './ContactChannels';
import { FloatingContactMenu } from './FloatingContactMenu';

/**
 * Optional floating contact button (docs/02), behind `settings.features.floatingContact`
 * (off by default). Renders nothing when off or when there is nothing beyond the page itself.
 * Mount it once in the site frame; hide it on pages that already show the form.
 */
export async function FloatingContact() {
  const settings = await getSettings();
  if (!settings.features.floatingContact) return null;
  const [locale, t] = await Promise.all([getLocale(), getTranslations('contact')]);

  const items = [
    { key: 'email', href: `mailto:${settings.emails.general}`, label: t('channels.email'), external: false },
    ...(settings.whatsapp
      ? [{ key: 'whatsapp', href: whatsappUrl(settings.whatsapp), label: t('channels.whatsapp'), external: true }]
      : []),
    ...(settings.bookingUrl
      ? [{ key: 'booking', href: settings.bookingUrl, label: t('channels.booking'), external: true }]
      : []),
  ];

  return (
    <FloatingContactMenu
      key={locale}
      items={items}
      openLabel={t('floating.open')}
      closeLabel={t('floating.close')}
    />
  );
}
