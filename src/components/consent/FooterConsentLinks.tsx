import { getTranslations } from 'next-intl/server';
import { getSettings } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import { toTrackingConfig } from '@/lib/tracking/config';
import { CookieSettingsButton } from './CookieSettingsButton';

interface FooterConsentLinksProps {
  locale: AppLocale;
  /** Classes of each item (the footer passes its own link style). */
  className?: string;
  /** Classes of the label span (e.g. the footer's `link-underline`). */
  labelClassName?: string;
  /** Wraps each item, e.g. in an <li>. Defaults to a fragment. */
  as?: 'li' | 'fragment';
}

/**
 * Footer entries of the consent layer (plan phase 5): "Cookie settings" always, and "Your privacy
 * choices" when the admin enables it or the US opt-out mode is on. Both reopen the preferences
 * sheet; they are buttons, so they never count as broken links.
 */
export async function FooterConsentLinks({
  locale,
  className,
  labelClassName,
  as = 'fragment',
}: FooterConsentLinksProps) {
  const [t, settings] = await Promise.all([
    getTranslations({ locale, namespace: 'consent.footer' }),
    getSettings(),
  ]);
  const showChoices = toTrackingConfig(settings.tracking, '').privacyChoicesLink;
  const items = [
    { key: 'cookie-settings', label: t('cookieSettings') },
    ...(showChoices ? [{ key: 'privacy-choices', label: t('privacyChoices') }] : []),
  ];
  return items.map((item) => {
    const button = (
      <CookieSettingsButton className={className}>
        <span className={labelClassName}>{item.label}</span>
      </CookieSettingsButton>
    );
    return as === 'li' ? <li key={item.key}>{button}</li> : <span key={item.key}>{button}</span>;
  });
}
