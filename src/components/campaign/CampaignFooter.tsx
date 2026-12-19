import { FooterConsentLinks } from '@/components/consent/FooterConsentLinks';
import { externalPath } from '@/components/site/contentLink';
import type { AppLocale } from '@/lib/i18n/routing';

interface CampaignFooterProps {
  locale: AppLocale;
  /** Copyright line with the exact legal name already filled in. */
  copyright: string;
  disclosure: string;
  footnote: string;
  labels: { nav: string; terms: string; privacy: string; cookies: string };
}

const linkClass =
  'inline-flex min-h-11 items-center text-small text-fg underline-offset-[0.25em] transition-colors duration-200 hover:text-fg-strong hover:underline';

/**
 * Short legal footer of a campaign landing (docs/05): settlement footnote, disclosure, exact legal
 * name, Terms / Privacy / Cookies and the cookie settings button.
 */
export function CampaignFooter({
  locale,
  copyright,
  disclosure,
  footnote,
  labels,
}: CampaignFooterProps) {
  const links = [
    { href: externalPath('/legal/terms', locale), label: labels.terms },
    { href: externalPath('/legal/privacy', locale), label: labels.privacy },
    { href: externalPath('/legal/cookies', locale), label: labels.cookies },
  ];
  return (
    <footer data-surface="white" className="border-t border-hairline pb-[calc(env(safe-area-inset-bottom)+96px)] md:pb-0">
      <div className="container-site flex flex-col gap-6 py-12 md:py-16">
        <p className="max-w-prose text-small text-fg-muted">
          <span aria-hidden="true">* </span>
          {footnote}
        </p>
        <p className="max-w-prose text-small text-fg-muted">{disclosure}</p>
        <div className="flex flex-col gap-4 border-t border-hairline pt-6 md:flex-row md:items-center md:justify-between">
          <p className="text-small text-fg">{copyright}</p>
          <nav aria-label={labels.nav}>
            <ul className="flex flex-wrap gap-x-6">
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={linkClass}>
                    {link.label}
                  </a>
                </li>
              ))}
              <FooterConsentLinks
                locale={locale}
                as="li"
                className={`${linkClass} cursor-pointer`}
              />
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
