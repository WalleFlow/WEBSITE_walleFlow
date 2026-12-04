import { getTranslations } from 'next-intl/server';
import type { SeoRouteKey } from '@/content/schema/seo';
import { getPageContent, getSection, getSeo, getSettings } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import { buildLlmsTxt, type LlmsLink } from '@/lib/seo/llms';
import { indexableRouteKeys, legalRouteKeys, pageUrl } from '@/lib/seo/routes';
import { fetchPageStates } from '@/lib/seo/sitemap';

/** Prerendered; refreshed when the tagged content it reads changes. */
export const dynamic = 'force-static';

/**
 * `/llms.txt` (docs/05): plain-text summary of Walle and links to the main pages, built only
 * from published content (no extra claims). English first, with the Spanish URLs listed after.
 */
export async function GET() {
  const locale: AppLocale = 'en';
  const [settings, home, global, about, homeSeo, states, t] = await Promise.all([
    getSettings(),
    getSection('home', 'hero', locale),
    getPageContent('global', locale),
    getSection('about', 'hero', locale),
    getSeo('home', locale),
    fetchPageStates(),
    getTranslations({ locale, namespace: 'seo' }),
  ]);

  const visible = (key: SeoRouteKey, l: AppLocale) => !states[`${key}:${l}`]?.noindex;
  const linksFor = async (keys: readonly SeoRouteKey[], l: AppLocale): Promise<LlmsLink[]> =>
    Promise.all(
      keys
        .filter((key) => visible(key, l))
        .map(async (key) => {
          const seo = await getSeo(key, l);
          return { title: seo.title, url: pageUrl(key, l), description: seo.description };
        }),
    );

  const mainKeys = indexableRouteKeys.filter(
    (key) => !(legalRouteKeys as readonly string[]).includes(key),
  );
  const [mainEn, legalEn, mainEs] = await Promise.all([
    linksFor(mainKeys, 'en'),
    linksFor(legalRouteKeys, 'en'),
    linksFor(mainKeys, 'es'),
  ]);

  const body = buildLlmsTxt({
    siteName: settings.siteName,
    summary: homeSeo.description,
    facts: [
      home.lead,
      about.lead,
      [
        global.betaNote.text,
        t('llms.operatedBy', { siteName: settings.siteName, legalName: settings.legalName }),
        settings.address.text ? t('llms.basedIn', { location: settings.address.text }) : '',
      ]
        .filter(Boolean)
        .join(' '),
      global.settlementFootnote.text,
      t('llms.contact', { email: settings.emails.general }),
    ],
    sections: [
      { heading: t('llms.pages'), links: mainEn },
      { heading: t('llms.legal'), links: legalEn },
      { heading: t('llms.spanish'), links: mainEs },
    ],
  });

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
