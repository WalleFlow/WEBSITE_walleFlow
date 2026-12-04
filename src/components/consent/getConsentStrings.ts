import { getTranslations } from 'next-intl/server';
import { localizedPath, type AppLocale } from '@/lib/i18n/routing';
import type { ConsentStrings } from './strings';

export async function getConsentStrings(locale: AppLocale): Promise<ConsentStrings> {
  const t = await getTranslations({ locale, namespace: 'consent' });
  const category = (key: 'necessary' | 'analytics' | 'marketing') => ({
    name: t(`categories.${key}.name`),
    description: t(`categories.${key}.description`),
  });
  return {
    banner: {
      label: t('banner.label'),
      title: t('banner.title'),
      body: t('banner.body'),
      acceptAll: t('banner.acceptAll'),
      reject: t('banner.reject'),
      choose: t('banner.choose'),
    },
    preferences: {
      title: t('preferences.title'),
      close: t('preferences.close'),
      save: t('preferences.save'),
      alwaysActive: t('preferences.alwaysActive'),
      gpc: t('preferences.gpc'),
      policy: t('preferences.policy'),
      policyHref: localizedPath(locale, '/legal/cookies'),
    },
    categories: {
      necessary: category('necessary'),
      analytics: category('analytics'),
      marketing: category('marketing'),
    },
  };
}
