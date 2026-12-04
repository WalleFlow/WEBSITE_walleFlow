import { TrackingScripts } from '@/components/tracking/TrackingScripts';
import { getLegalDocument, getSettings } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import { testOverridesAllowed, toTrackingConfig } from '@/lib/tracking/config';
import { consentVersionFrom } from '@/lib/tracking/consent';
import { ConsentBanner } from './ConsentBanner';
import { ConsentProvider } from './ConsentProvider';
import { getConsentStrings } from './getConsentStrings';
import { PreferencesSheet } from './PreferencesSheet';

/**
 * Everything the consent and measurement layer needs on a page, in one server component:
 * provider (cookies + GPC), banner, preferences sheet and the TrackingScripts island (scripts,
 * page views, attribution, DOM listeners). Mount it ONCE per layout (site frame, campaign layout).
 * Static: reads the cached settings and the Cookie Policy versions.
 */
export async function SiteConsent({ locale }: { locale: AppLocale }) {
  const [settings, strings, cookiesEn, cookiesEs] = await Promise.all([
    getSettings(),
    getConsentStrings(locale),
    getLegalDocument('cookies', 'en'),
    getLegalDocument('cookies', 'es'),
  ]);
  const version = consentVersionFrom(cookiesEn.version, cookiesEs.version);
  const config = toTrackingConfig(settings.tracking, version);

  return (
    <ConsentProvider
      config={config}
      testSettings={testOverridesAllowed() ? settings.tracking : null}
    >
      <ConsentBanner strings={strings} />
      <PreferencesSheet strings={strings} />
      <TrackingScripts />
    </ConsentProvider>
  );
}
