import { z } from 'zod';
import { heroSchema, itemSchema, linkSchema, optionalText, text, titledLineSchema } from './common';

/**
 * One zod schema per editable section, grouped by page. This registry is the only
 * source of the content types: the public fetchers validate rows with it and the
 * admin (phase 6) generates its forms from the same schemas.
 *
 * Database mapping: `content_sections.page` = page key, `.section` = section key,
 * `.data` = the object described by the schema.
 */

const textBlock = z.object({ text: text(1200) });

const solutionMockupSchema = z.object({
  /** What is being paid for, e.g. "Day charter deposit". */
  label: text(120),
  /** Display amount, already formatted, net of fees (sample only). */
  amount: text(20),
  /** "Sample" / "Ejemplo" tag shown on every product mockup. */
  tag: text(20),
  showQr: z.boolean(),
});

const solutionPageSchemas = {
  hero: heroSchema,
  uses: z.object({ items: z.array(itemSchema).min(1).max(6) }),
  mockup: solutionMockupSchema,
};

export const sectionSchemas = {
  global: {
    tagline: textBlock,
    betaNote: textBlock,
    /** `footnote.settlement`: referenced by every "typically within minutes*" claim. */
    settlementFootnote: textBlock,
  },
  home: {
    hero: heroSchema.extend({
      primaryCta: linkSchema,
      secondaryCta: linkSchema,
      mockup: z.object({
        concept: text(120),
        amount: text(20),
        payLabel: text(40),
        note: text(60),
      }),
    }),
    wait: z.object({
      title: text(200),
      body: text(1200),
      compare: z.object({
        traditional: z.object({ label: text(80), value: text(80) }),
        walle: z.object({ label: text(80), value: text(80) }),
      }),
    }),
    how: z.object({
      title: text(200),
      steps: z.array(itemSchema).length(3),
      /** Labels of the ledger line nodes, in order. */
      nodes: z.array(text(30)).length(4),
      definition: text(600),
      link: linkSchema,
    }),
    ways: z.object({
      title: text(200),
      items: z.array(itemSchema.extend({ key: z.enum(['web', 'link', 'qr']) })).length(3),
      dashboard: text(400),
    }),
    custody: z.object({
      title: text(200),
      body: text(1200),
      points: z.array(itemSchema).min(1).max(6),
      link: linkSchema,
    }),
    solutions: z.object({
      title: text(200),
      items: z
        .array(
          itemSchema.extend({
            route: z.enum(['rentals', 'construction-home-services', 'restaurants-bars']),
          }),
        )
        .length(3),
      /** Label of the per-panel link ("Explore"). */
      linkLabel: text(40),
    }),
    faq: z.object({
      title: text(200),
      allLink: linkSchema,
    }),
    cta: z.object({
      title: text(200),
      body: text(600),
      cta: linkSchema,
    }),
  },
  'how-it-works': {
    hero: heroSchema,
    sees: z.object({
      title: text(200),
      customer: z.object({ label: text(80), items: z.array(text(300)).min(1).max(8) }),
      merchant: z.object({ label: text(80), items: z.array(text(300)).min(1).max(8) }),
    }),
    money: z.object({
      title: text(200),
      columns: z.object({ step: text(40), what: text(40), who: text(40) }),
      rows: z
        .array(z.object({ step: text(60), what: text(300), who: text(200) }))
        .min(1)
        .max(6),
      /** Final row that spans the whole flow ("Throughout"). */
      throughout: z.object({ step: text(60), what: text(300), who: text(200) }),
    }),
    start: z.object({
      title: text(200),
      steps: z.array(itemSchema).min(1).max(8),
    }),
    glossary: z.object({
      title: text(200),
      terms: z
        .array(z.object({ term: text(60), definition: text(400) }))
        .min(1)
        .max(20),
    }),
  },
  solutions: {
    hero: heroSchema,
  },
  rentals: solutionPageSchemas,
  'construction-home-services': solutionPageSchemas,
  'restaurants-bars': solutionPageSchemas,
  security: {
    hero: heroSchema,
    points: z.object({
      items: z
        .array(
          itemSchema.extend({
            key: z.enum(['custody', 'partners', 'kyb', 'data', 'use', 'report']),
            link: linkSchema.optional(),
          }),
        )
        .min(1)
        .max(8),
    }),
  },
  about: {
    hero: heroSchema,
    mission: textBlock,
    beliefs: z.object({ items: z.array(titledLineSchema).min(1).max(6) }),
    /** Optional section; it only renders when the `teamSection` setting is on. */
    team: z.object({
      members: z.array(z.object({ name: text(120), role: optionalText(120) })).max(12),
    }),
    company: textBlock,
  },
  contact: {
    hero: heroSchema,
    /** `{email}` is replaced with the general contact address from settings. */
    channels: z.object({ emailPrompt: text(120) }),
  },
  'thank-you': {
    hero: z.object({
      title: text(120),
      body: text(400),
      link: linkSchema,
    }),
  },
  'not-found': {
    hero: z.object({
      title: text(120),
      body: text(400),
      cta: linkSchema,
    }),
  },
  footer: {
    disclosure: textBlock,
    /** `{year}` and `{legalName}` are replaced at render time. */
    copyright: z.object({ template: text(300) }),
  },
} as const;

export type SectionSchemas = typeof sectionSchemas;
export type ContentPage = keyof SectionSchemas;
export type SectionKey<P extends ContentPage> = keyof SectionSchemas[P] & string;
export type SectionData<P extends ContentPage, S extends SectionKey<P>> = z.infer<
  SectionSchemas[P][S] extends z.ZodType ? SectionSchemas[P][S] : never
>;
/** All sections of a page, fully typed. */
export type PageContent<P extends ContentPage> = {
  [S in SectionKey<P>]: SectionData<P, S>;
};

export const contentPages = Object.keys(sectionSchemas) as ContentPage[];

export function getSectionSchema<P extends ContentPage, S extends SectionKey<P>>(
  page: P,
  section: S,
): z.ZodType<SectionData<P, S>> {
  return (sectionSchemas[page] as Record<string, z.ZodType>)[section] as z.ZodType<
    SectionData<P, S>
  >;
}
