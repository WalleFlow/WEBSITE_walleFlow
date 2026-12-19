import type { ContentLocale } from '@/content/schema/common';
import { faqDefaultsSchema, type Faq, type FaqFilter } from '@/content/schema/faq';
import { legalIndexSchema, type LegalDocKey } from '@/content/schema/legal';
import type { ContentPage, PageContent, SectionData, SectionKey } from '@/content/schema/sections';
import { seoDefaultsSchema, type SeoEntry, type SeoRouteKey } from '@/content/schema/seo';
import enAbout from './en/about.json';
import enConstruction from './en/construction-home-services.json';
import enContact from './en/contact.json';
import enFooter from './en/footer.json';
import enGlobal from './en/global.json';
import enHome from './en/home.json';
import enHow from './en/how-it-works.json';
import enNotFound from './en/not-found.json';
import enRentals from './en/rentals.json';
import enRestaurants from './en/restaurants-bars.json';
import enSecurity from './en/security.json';
import enSolutions from './en/solutions.json';
import enThankYou from './en/thank-you.json';
import esAbout from './es/about.json';
import esConstruction from './es/construction-home-services.json';
import esContact from './es/contact.json';
import esFooter from './es/footer.json';
import esGlobal from './es/global.json';
import esHome from './es/home.json';
import esHow from './es/how-it-works.json';
import esNotFound from './es/not-found.json';
import esRentals from './es/rentals.json';
import esRestaurants from './es/restaurants-bars.json';
import esSecurity from './es/security.json';
import esSolutions from './es/solutions.json';
import esThankYou from './es/thank-you.json';
import faqsJson from './faqs.json';
import legalIndexJson from './legal/index.json';
import seoJson from './seo.json';

type RawPages = Record<ContentPage, unknown>;

/**
 * Raw default content per locale and page: docs/03 transcribed verbatim.
 * Typed as `unknown` on purpose — callers go through `getDefaultSection`, and the
 * unit tests parse every section with its zod schema.
 */
export const rawDefaultPages: Record<ContentLocale, RawPages> = {
  en: {
    global: enGlobal,
    home: enHome,
    'how-it-works': enHow,
    solutions: enSolutions,
    rentals: enRentals,
    'construction-home-services': enConstruction,
    'restaurants-bars': enRestaurants,
    security: enSecurity,
    about: enAbout,
    contact: enContact,
    'thank-you': enThankYou,
    'not-found': enNotFound,
    footer: enFooter,
  },
  es: {
    global: esGlobal,
    home: esHome,
    'how-it-works': esHow,
    solutions: esSolutions,
    rentals: esRentals,
    'construction-home-services': esConstruction,
    'restaurants-bars': esRestaurants,
    security: esSecurity,
    about: esAbout,
    contact: esContact,
    'thank-you': esThankYou,
    'not-found': esNotFound,
    footer: esFooter,
  },
};

/** Default data of one section (validated by the unit tests against its schema). */
export function getDefaultSection<P extends ContentPage, S extends SectionKey<P>>(
  page: P,
  section: S,
  locale: ContentLocale,
): SectionData<P, S> {
  const pageData = rawDefaultPages[locale][page] as Record<string, unknown>;
  return pageData[section] as SectionData<P, S>;
}

/** Default data of every section of a page. */
export function getDefaultPageContent<P extends ContentPage>(
  page: P,
  locale: ContentLocale,
): PageContent<P> {
  return rawDefaultPages[locale][page] as PageContent<P>;
}

export const defaultFaqEntries = faqDefaultsSchema.parse(faqsJson);

/** Default FAQs for one locale, sorted, optionally filtered like `getFaqs`. */
export function getDefaultFaqs(locale: ContentLocale, filter: FaqFilter = { scope: 'all' }): Faq[] {
  return defaultFaqEntries
    .map((entry) => ({
      translationKey: entry.translationKey,
      locale,
      question: entry[locale].question,
      answer: entry[locale].answer,
      sort: entry.sort,
      showOnHome: entry.showOnHome,
      pages: entry.pages,
    }))
    .filter((faq) => matchesFaqFilter(faq, filter))
    .sort((a, b) => a.sort - b.sort);
}

export function matchesFaqFilter(faq: Faq, filter: FaqFilter): boolean {
  if (filter.scope === 'home') return faq.showOnHome;
  if (filter.scope === 'page') return faq.pages.includes(filter.page);
  return true;
}

export const defaultSeo = seoDefaultsSchema.parse(seoJson);

export function getDefaultSeo(route: SeoRouteKey, locale: ContentLocale): SeoEntry {
  return defaultSeo[locale][route];
}

export const legalIndex = legalIndexSchema.parse(legalIndexJson);

export function getLegalTitle(doc: LegalDocKey, locale: ContentLocale): string {
  const entry = legalIndex.documents.find((d) => d.key === doc);
  return entry ? entry.title[locale] : doc;
}

/** Version and effective date of a default legal document (per-document override or the index's). */
export function getLegalDefaultMeta(doc: LegalDocKey): { version: string; effectiveDate: string } {
  const entry = legalIndex.documents.find((d) => d.key === doc);
  return {
    version: entry?.version ?? legalIndex.version,
    effectiveDate: entry?.effectiveDate ?? legalIndex.effectiveDate,
  };
}
