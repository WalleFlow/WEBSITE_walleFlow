import { getTranslations } from 'next-intl/server';
import type { SeoRouteKey } from '@/content/schema/seo';
import { getSection, getSeo, getSettings } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  organizationJsonLd,
  serviceJsonLd,
  websiteJsonLd,
  type Crumb,
  type FaqItem,
  type JsonLdNode,
} from '@/lib/seo/json-ld';
import { flattenHeadline } from '@/lib/seo/headline';
import { pageUrl, solutionRouteKeys } from '@/lib/seo/routes';
import { JsonLd } from './JsonLd';

interface PageJsonLdProps {
  routeKey: SeoRouteKey;
  locale: AppLocale;
  /** Exactly the FAQs rendered on the page (FAQPage); omit when the page shows none. */
  faqs?: readonly FaqItem[];
  /** Visible name of the page in breadcrumbs (verticals); defaults to the SEO title. */
  name?: string;
}

function isSolution(key: SeoRouteKey): boolean {
  return (solutionRouteKeys as readonly string[]).includes(key);
}

/**
 * Structured data of a public page (docs/05): Organization + WebSite on the Home, BreadcrumbList
 * on inner pages, FAQPage where FAQs are rendered and Service on each vertical.
 */
export async function PageJsonLd({ routeKey, locale, faqs = [], name }: PageJsonLdProps) {
  const [settings, seo, t] = await Promise.all([
    getSettings(),
    getSeo(routeKey, locale),
    getTranslations({ locale, namespace: 'seo' }),
  ]);
  const url = pageUrl(routeKey, locale);
  const nodes: (JsonLdNode | null)[] = [];

  if (routeKey === 'home') {
    nodes.push(organizationJsonLd(settings, locale));
    nodes.push(websiteJsonLd(settings, locale, url, seo.description));
  } else {
    const crumbs: Crumb[] = [{ name: t('breadcrumbHome'), url: pageUrl('home', locale) }];
    const current = name ?? seo.title;
    if (isSolution(routeKey)) {
      const solutionsHero = await getSection('solutions', 'hero', locale);
      crumbs.push({
        name: flattenHeadline(solutionsHero.title),
        url: pageUrl('solutions', locale),
      });
      nodes.push(
        serviceJsonLd({
          name: current,
          description: seo.description,
          url,
          locale,
          providerName: settings.siteName,
        }),
      );
    }
    crumbs.push({ name: current, url });
    nodes.unshift(breadcrumbJsonLd(crumbs));
  }

  nodes.push(faqPageJsonLd(faqs, locale));
  return <JsonLd data={nodes} />;
}
