import { getTranslations } from 'next-intl/server';
import { getSettings } from '@/lib/content';
import { Link } from '@/lib/i18n/navigation';
import type { AppLocale } from '@/lib/i18n/routing';
import { phoneCountryOptions } from '@/lib/phone/countries';
import { businessTypes, leadErrorKeys, monthlyVolumes, type LeadErrorKey } from '@/lib/validation/lead';
import type { ContactFormStrings } from './strings';

/**
 * Builds the ContactForm strings for a locale (server only). Phase 5 landings call this too:
 * `<ContactForm strings={await getContactFormStrings(locale)} … />`.
 */
export async function getContactFormStrings(locale: AppLocale): Promise<ContactFormStrings> {
  const [t, settings] = await Promise.all([
    getTranslations({ locale, namespace: 'contact' }),
    getSettings(),
  ]);

  const errors = Object.fromEntries(
    leadErrorKeys.map((key) => [key, t.raw(`errors.${key}`) as string]),
  ) as Record<LeadErrorKey, string>;

  return {
    formLabel: t('form.label'),
    labels: {
      name: t('form.name'),
      email: t('form.email'),
      company: t('form.company'),
      phone: t('form.phone'),
      phoneCountry: t('form.phoneCountry'),
      businessType: t('form.businessType'),
      businessTypeOther: t('form.businessTypeOther'),
      monthlyVolume: t('form.monthlyVolume'),
      message: t('form.message'),
      consentMarketing: t('form.consentMarketing'),
    },
    consentPrivacy: t.rich('form.consentPrivacy', {
      link: (chunks) => (
        <Link
          href="/legal/privacy"
          target="_blank"
          rel="noopener"
          className="font-bold text-forest underline decoration-[color-mix(in_oklab,var(--color-forest)_35%,transparent)] underline-offset-[0.2em] transition-[text-decoration-color] hover:decoration-forest"
        >
          {chunks}
          <span className="sr-only"> {t('form.newTab')}</span>
        </Link>
      ),
    }),
    choose: t('form.choose'),
    honeypot: t('form.honeypot'),
    submit: t('form.submit'),
    pending: t('form.pending'),
    success: t.raw('form.success') as string,
    successTitle: t('form.successTitle'),
    businessTypes: businessTypes.map((value) => ({
      value,
      label: t(`options.businessType.${value}`),
    })),
    monthlyVolumes: monthlyVolumes.map((value) => ({
      value,
      label: t(`options.monthlyVolume.${value}`),
    })),
    phoneCountries: phoneCountryOptions(locale),
    errors,
    contactEmail: settings.emails.general,
  };
}
