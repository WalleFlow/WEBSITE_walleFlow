import { describe, expect, it } from 'vitest';
import { defaultSiteSettings } from '@/content/defaults/settings';
import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  markdownToPlainText,
  organizationJsonLd,
  serializeJsonLd,
  serviceJsonLd,
  websiteJsonLd,
} from '@/lib/seo/json-ld';
import { buildLlmsTxt } from '@/lib/seo/llms';

const origin = 'https://walleflow.vercel.app';
const LS = String.fromCharCode(0x2028);

describe('serializeJsonLd', () => {
  it('escapes characters that could break out of the script element', () => {
    const json = serializeJsonLd({ name: `</script><script>alert(1)</script> & ${LS}` });
    expect(json).not.toContain('<');
    expect(json).not.toContain('>');
    expect(json).not.toContain('&');
    expect(json).not.toContain(LS);
    expect(JSON.parse(json)).toEqual({ name: `</script><script>alert(1)</script> & ${LS}` });
  });
});

describe('builders', () => {
  it('Organization: required fields, exact legal name, no invented data', () => {
    const org = organizationJsonLd(defaultSiteSettings, 'en', origin);
    expect(org).toMatchObject({
      '@type': 'Organization',
      name: 'Walle',
      legalName: 'Worldwide Asset Liquidity & Ledger Exchange LLC',
      url: `${origin}/`,
      logo: { url: `${origin}/icon.png` },
      address: { addressLocality: 'Miami', addressRegion: 'FL', addressCountry: 'US' },
    });
    expect(org).not.toHaveProperty('sameAs');
    for (const field of [
      'telephone',
      'aggregateRating',
      'review',
      'foundingDate',
      'numberOfEmployees',
    ]) {
      expect(org).not.toHaveProperty(field);
    }
  });

  it('Organization: sameAs lists only configured socials', () => {
    const settings = {
      ...defaultSiteSettings,
      socials: {
        ...defaultSiteSettings.socials,
        linkedin: 'https://www.linkedin.com/company/walle',
      },
    };
    expect(organizationJsonLd(settings, 'es', origin).sameAs).toEqual([
      'https://www.linkedin.com/company/walle',
    ]);
  });

  it('WebSite carries the language', () => {
    expect(websiteJsonLd(defaultSiteSettings, 'es', `${origin}/es`, 'd', origin)).toMatchObject({
      '@type': 'WebSite',
      url: `${origin}/es`,
      inLanguage: 'es-US',
    });
  });

  it('BreadcrumbList has 1-based positions, names and absolute items', () => {
    const list = breadcrumbJsonLd([
      { name: 'Home', url: `${origin}/` },
      { name: 'Solutions', url: `${origin}/solutions` },
    ]);
    expect(list.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: 'Solutions', item: `${origin}/solutions` },
    ]);
  });

  it('FAQPage uses the rendered questions and plain-text answers; null when empty', () => {
    expect(faqPageJsonLd([], 'en')).toBeNull();
    const faq = faqPageJsonLd(
      [{ question: 'Q?', answer: 'See **our** [security page](/security) and `USDC`.' }],
      'en',
    );
    expect(faq?.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'Q?',
        acceptedAnswer: { '@type': 'Answer', text: 'See our security page and USDC.' },
      },
    ]);
  });

  it('markdownToPlainText strips HTML and list markers', () => {
    expect(markdownToPlainText('<b>x</b>\n\n- one\n- two')).toBe('x\n\none\ntwo');
  });

  it('Service references the provider, with no price', () => {
    const service = serviceJsonLd({
      name: 'Boat and car rentals',
      description: 'd',
      url: `${origin}/solutions/rentals`,
      locale: 'en',
      providerName: 'Walle',
      origin,
    });
    expect(service).toMatchObject({
      '@type': 'Service',
      provider: { name: 'Walle', url: `${origin}/` },
    });
    expect(service).not.toHaveProperty('offers');
  });
});

describe('llms.txt', () => {
  it('renders the llmstxt.org shape', () => {
    const text = buildLlmsTxt({
      siteName: 'Walle',
      summary: 'Summary.',
      facts: ['Fact one,\nwrapped.'],
      sections: [
        {
          heading: 'Pages',
          links: [{ title: 'About', url: `${origin}/about`, description: 'About us.' }],
        },
        { heading: 'Empty', links: [] },
      ],
    });
    expect(text).toBe(
      `# Walle\n\n> Summary.\n\nFact one, wrapped.\n\n## Pages\n\n- [About](${origin}/about): About us.\n`,
    );
  });
});
