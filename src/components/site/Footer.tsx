import { useTranslations } from 'next-intl';
import { settings } from '@/content/defaults';
import { Link } from '@/lib/i18n/navigation';
import type { AppPathname } from '@/lib/i18n/routing';

type SocialKey = keyof typeof settings.socials;

interface FooterColumn {
  title: string;
  links: { href: AppPathname; label: string }[];
}

const linkClass = 'inline-flex min-h-11 items-center text-base text-fg transition-colors duration-200 hover:text-fg-strong';

/**
 * Footer on the deep surface: large logotype and tagline, link columns, contact email, socials
 * (only those with a URL), the legal disclosure and the exact legal name. "Cookie settings" and
 * Insights join when they exist (phases 5 and 6).
 */
export function Footer() {
  const t = useTranslations('footer');
  const nav = useTranslations('nav');
  const common = useTranslations('common');

  const columns: FooterColumn[] = [
    {
      title: t('product'),
      links: [
        { href: '/how-it-works', label: nav('howItWorks') },
        { href: '/solutions', label: nav('solutions') },
        { href: '/security', label: nav('security') },
      ],
    },
    {
      title: t('company'),
      links: [
        { href: '/about', label: nav('about') },
        { href: '/contact', label: nav('contact') },
      ],
    },
    {
      title: t('legal'),
      links: [
        { href: '/legal/terms', label: t('terms') },
        { href: '/legal/privacy', label: t('privacy') },
        { href: '/legal/cookies', label: t('cookies') },
        { href: '/legal/acceptable-use', label: t('acceptableUse') },
        { href: '/legal/disclosures', label: t('disclosures') },
      ],
    },
  ];

  const socials = (Object.entries(settings.socials) as [SocialKey, string][]).filter(
    ([, url]) => url.trim() !== '',
  );

  return (
    <footer data-surface="deep" className="relative">
      <div className="container-site pt-[clamp(80px,11vw,168px)] pb-[clamp(36px,5vw,64px)]">
        <div className="grid-site gap-y-16">
          <div className="col-span-4 md:col-span-12 lg:col-span-5">
            <p
              translate="no"
              className="logotype -ml-[0.02em] text-[clamp(4rem,9vw,8.5rem)] text-fg-strong"
            >
              {common('logotype')}
            </p>
            <p className="mt-5 text-tagline text-fg">{common('tagline')}</p>
          </div>

          <nav
            aria-label={t('label')}
            className="col-span-4 grid grid-cols-2 gap-x-8 gap-y-12 md:col-span-12 md:grid-cols-3 lg:col-span-6 lg:col-start-7"
          >
            {columns.map((column) => (
              <div key={column.title} className={column.links.length > 3 ? 'col-span-2 md:col-span-1' : undefined}>
                <h2 className="text-small font-bold text-fg-muted">{column.title}</h2>
                <ul className="mt-3">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={linkClass}>
                        <span className="link-underline">{link.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-[clamp(64px,8vw,120px)] border-t border-hairline pt-8">
          <div className="grid-site gap-y-8">
            <div className="col-span-4 flex flex-col items-start gap-1 md:col-span-12 lg:col-span-5">
              <a href={`mailto:${settings.emails.general}`} className={linkClass}>
                <span className="link-underline">{settings.emails.general}</span>
              </a>
              {socials.length > 0 ? (
                <ul aria-label={t('socials')} className="flex flex-wrap gap-x-6">
                  {socials.map(([key, url]) => (
                    <li key={key}>
                      <a href={url} rel="me noopener noreferrer" target="_blank" className={linkClass}>
                        <span className="link-underline">{t(key)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className="col-span-4 md:col-span-12 lg:col-span-6 lg:col-start-7">
              <p className="max-w-prose text-small text-fg">{t('disclosure')}</p>
              <p className="mt-6 text-small text-fg-muted">
                {t('copyright', { year: new Date().getFullYear(), legalName: settings.legalName })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
