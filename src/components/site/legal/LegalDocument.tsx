import type { Element, ElementContent } from 'hast';
import type { LegalDocument as LegalDoc } from '@/content/schema/legal';
import type { SiteSettingsData } from '@/content/schema/settings';
import type { AppLocale } from '@/lib/i18n/routing';
import type { CookieTable as CookieTableData } from '@/lib/tracking/cookie-table';
import { Markdown } from '../Markdown';
import { CookieTable } from './CookieTable';
import { fillPlaceholders, plainHeading, tableOfContents } from './legalText';

interface LegalDocumentProps {
  doc: LegalDoc;
  settings: SiteSettingsData;
  locale: AppLocale;
  labels: { onThisPage: string; meta: string };
  /** Rendered in place of a `[[cookie-table]]` paragraph (Cookie Policy only). */
  cookieTable?: CookieTableData | null;
}

function textOf(node: Element | ElementContent): string {
  if (node.type === 'text') return node.value;
  if (node.type === 'element') return node.children.map(textOf).join('');
  return '';
}

/**
 * Reading template of the legal pages: a cream header with the H1, version and effective date,
 * then the reading body on white under a hairline (docs/02, "Revisión v3": long reading keeps a
 * light surface). A sticky table of contents built from the "##" headings (a collapsible list on phones) and a 68ch column
 * of sanitized Markdown with the settings placeholders filled in.
 */
export function LegalDocument({ doc, settings, locale, labels, cookieTable }: LegalDocumentProps) {
  const body = fillPlaceholders(doc.bodyMd, settings);
  const toc = tableOfContents(body);
  const queue = new Map<string, string[]>();
  for (const entry of toc) queue.set(entry.title, [...(queue.get(entry.title) ?? []), entry.id]);

  const tocList = (
    <ol className="flex flex-col gap-0.5 text-[0.9375rem]">
      {toc.map((entry) => (
        <li key={entry.id}>
          <a
            href={`#${entry.id}`}
            className="flex min-h-9 items-center text-fg-muted transition-colors duration-200 hover:text-fg-strong"
          >
            {entry.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="relative">
      <header data-surface="cream">
        <div className="container-site pt-[clamp(136px,18vh,208px)] pb-[clamp(48px,7vw,96px)]">
          <div className="grid-site">
            <div className="col-span-4 md:col-span-10 md:col-start-2">
              <h1 className="text-h1 text-fg-strong">{doc.title}</h1>
              <p className="mt-5 text-base text-fg-muted">{labels.meta}</p>
            </div>
          </div>
        </div>
      </header>

      <div data-surface="white" className="border-t border-hairline">
        <div className="container-site pt-[clamp(40px,6vw,80px)] pb-[clamp(72px,11vw,176px)]">
          <div className="grid-site gap-y-[clamp(40px,6vw,80px)]">
            {toc.length > 0 ? (
              <>
                <details className="col-span-4 border-y border-hairline md:col-span-10 md:col-start-2 lg:hidden">
                  <summary className="flex min-h-13 cursor-pointer items-center font-bold text-fg-strong">
                    {labels.onThisPage}
                  </summary>
                  <nav aria-label={labels.onThisPage} className="pb-5">
                    {tocList}
                  </nav>
                </details>
                <aside className="hidden lg:col-span-3 lg:col-start-2 lg:block">
                  <nav
                    aria-label={labels.onThisPage}
                    className="sticky top-28 border-t border-hairline pt-5"
                  >
                    <p className="mb-3 text-small font-bold text-fg-strong">{labels.onThisPage}</p>
                    {tocList}
                  </nav>
                </aside>
              </>
            ) : null}

            <article className="col-span-4 prose-legal max-w-prose md:col-span-10 md:col-start-2 lg:col-span-7 lg:col-start-5">
              <Markdown
                locale={locale}
                components={{
                  h2: ({ node, children }) => {
                    const title = node ? plainHeading(textOf(node)) : '';
                    const id = queue.get(title)?.shift();
                    return <h2 id={id}>{children}</h2>;
                  },
                  h1: ({ children }) => <h2>{children}</h2>,
                  p: ({ node, children }) => {
                    if (node && textOf(node).trim() === '[[cookie-table]]') {
                      return cookieTable ? <CookieTable table={cookieTable} /> : null;
                    }
                    return <p>{children}</p>;
                  },
                }}
              >
                {body}
              </Markdown>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
