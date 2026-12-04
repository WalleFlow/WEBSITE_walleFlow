import type { SiteSettingsData } from '@/content/schema/settings';
import type { AppLocale } from '@/lib/i18n/routing';
import { absoluteUrl, siteOrigin } from './site';

/*
 * schema.org builders. Only facts that exist in the settings or the rendered content: no
 * ratings, reviews, prices, founding dates, phone numbers or employee counts, and never the
 * name of a payment provider (CLAUDE.md, docs/00).
 */

export type JsonLdNode = Record<string, unknown>;

const LANGUAGE_TAGS: Record<AppLocale, string> = { en: 'en-US', es: 'es-US' };

/** Characters that could end the script element or break the HTML/JS parser. */
const UNSAFE_IN_SCRIPT = new RegExp(`[<>&${String.fromCharCode(0x2028, 0x2029)}]`, 'g');

/**
 * JSON for a `<script type="application/ld+json">`. `<`, `>`, `&` and the line separators are
 * escaped as Unicode so a value can never close the script element or break the document.
 */
export function serializeJsonLd(data: JsonLdNode | JsonLdNode[]): string {
  return JSON.stringify(data).replace(
    UNSAFE_IN_SCRIPT,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

export function organizationId(origin: string = siteOrigin()): string {
  return `${origin}/#organization`;
}

export function websiteId(origin: string = siteOrigin()): string {
  return `${origin}/#website`;
}

/** Organization: names, URL, logo, contact emails, Miami address region and configured socials. */
export function organizationJsonLd(
  settings: SiteSettingsData,
  locale: AppLocale,
  origin: string = siteOrigin(),
): JsonLdNode {
  const sameAs = Object.values(settings.socials).filter((url) => url.startsWith('https://'));
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId(origin),
    name: settings.siteName,
    legalName: settings.legalName,
    url: absoluteUrl('/', origin),
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/icon.png', origin),
      width: 512,
      height: 512,
    },
    email: settings.emails.general,
    // docs/00: headquarters published as "Miami, Florida" only; no street address.
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Miami',
      addressRegion: 'FL',
      addressCountry: 'US',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: settings.emails.general,
        availableLanguage: ['English', 'Spanish'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'security',
        email: settings.emails.security,
        availableLanguage: ['English', 'Spanish'],
      },
    ],
    ...(sameAs.length > 0 ? { sameAs } : {}),
    inLanguage: LANGUAGE_TAGS[locale],
  };
}

/** WebSite of the Home, in the page's language. */
export function websiteJsonLd(
  settings: SiteSettingsData,
  locale: AppLocale,
  homeUrl: string,
  description: string,
  origin: string = siteOrigin(),
): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId(origin),
    name: settings.siteName,
    url: homeUrl,
    description,
    inLanguage: LANGUAGE_TAGS[locale],
    publisher: { '@id': organizationId(origin) },
  };
}

export interface Crumb {
  name: string;
  url: string;
}

/** BreadcrumbList: positions start at 1; every item has name and absolute URL. */
export function breadcrumbJsonLd(crumbs: readonly Crumb[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

/**
 * Markdown answer → plain text for `acceptedAnswer.text`: links keep their label, emphasis and
 * code marks are dropped, raw HTML is removed. Same words the visitor reads.
 */
export function markdownToPlainText(markdown: string): string {
  // Strip tags until nothing changes, so nested fragments ("<scr<b>ipt>") cannot rebuild a tag.
  let text = markdown;
  let previous: string;
  do {
    previous = text;
    text = text.replace(/<[^>]*>/g, '');
  } while (text !== previous);
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(\*|_)(.+?)\1/g, '$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface FaqItem {
  question: string;
  answer: string;
}

/** FAQPage from exactly the questions and answers rendered on the page; null when empty. */
export function faqPageJsonLd(faqs: readonly FaqItem[], locale: AppLocale): JsonLdNode | null {
  if (faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: LANGUAGE_TAGS[locale],
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: markdownToPlainText(faq.answer) },
    })),
  };
}

/** Service of a vertical page (docs/05): what it is, who provides it, where. No prices. */
export function serviceJsonLd(input: {
  name: string;
  description: string;
  url: string;
  locale: AppLocale;
  providerName: string;
  origin?: string;
}): JsonLdNode {
  const origin = input.origin ?? siteOrigin();
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: input.name,
    description: input.description,
    url: input.url,
    serviceType: input.name,
    provider: {
      '@type': 'Organization',
      '@id': organizationId(origin),
      name: input.providerName,
      url: absoluteUrl('/', origin),
    },
    areaServed: { '@type': 'Country', name: 'US' },
    inLanguage: LANGUAGE_TAGS[input.locale],
  };
}
