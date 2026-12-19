import { getLocale, getTranslations } from 'next-intl/server';
import type { SiteSettingsData } from '@/content/schema/settings';
import { FooterConsentLinks } from '@/components/consent/FooterConsentLinks';
import { getPageContent, getSettings } from '@/lib/content';
import { Link } from '@/lib/i18n/navigation';
import { Wordmark } from './graphics/Wordmark';
import { MotionControl } from './MotionControl';
import { WStrokes } from './graphics/WStrokes';
import type { AppLocale, AppPathname } from '@/lib/i18n/routing';

type SocialKey = keyof SiteSettingsData['socials'];

interface FooterColumn {
  title: string;
  links: { href: AppPathname; label: string }[];
  /** Appends the consent entries (Cookie settings, Your privacy choices). */
  consent?: boolean;
}

const linkClass =
  'inline-flex min-h-11 items-center text-base text-fg transition-colors duration-200 hover:text-fg-strong';

/**
 * Footer on the white surface (deep before the v3 inversion, docs/02-diseno.md): large lockup (the mark as the initial of "Walle") and tagline over
 * the W strokes, link columns, contact email, socials
 * (only those with a URL), the legal disclosure and the exact legal name. The Legal column ends
 * with "Cookie settings" (always) and "Your privacy choices" (US opt-out mode); Insights joins
 * when it exists (phase 6).
 */
export async function Footer() {
  const locale = (await getLocale()) as AppLocale;
  const [t, nav, common, settings, content] = await Promise.all([
    getTranslations('footer'),
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
    getPageContent('footer', locale),
  ]);
  const copyright = content.copyright.template
    .replace('{year}', String(new Date().getFullYear()))
    .replace('{legalName}', settings.legalName);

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
        { href: '/legal/refunds', label: t('refunds') },
        { href: '/legal/disclosures', label: t('disclosures') },
      ],
      consent: true,
    },
  ];

  const socials = (Object.entries(settings.socials) as [SocialKey, string][]).filter(
    ([, url]) => url.trim() !== '',
  );

  return (
    <footer data-surface="white" className="relative isolate overflow-clip border-t border-hairline">
      <WStrokes tone="on-cream" align="right" />
      <div className="container-site pt-[clamp(80px,11vw,168px)] pb-[clamp(36px,5vw,64px)]">
        <div className="grid-site gap-y-16">
          <div data-rise="" className="col-span-4 md:col-span-12 lg:col-span-5">
            <p className="text-[clamp(4.25rem,10vw,8.75rem)] text-fg-strong">
              <span className="sr-only">{common('siteName')}</span>
              <Wordmark tail={common('logotypeTail')} />
            </p>
            <p className="mt-5 text-tagline text-fg">{common('tagline')}</p>
          </div>

          <nav
            aria-label={t('label')}
            className="col-span-4 grid grid-cols-2 gap-x-8 gap-y-12 md:col-span-12 md:grid-cols-3 lg:col-span-6 lg:col-start-7"
          >
            {columns.map((column, index) => (
              <div
                key={column.title}
                data-rise=""
                style={{ '--rise-i': index + 1 } as React.CSSProperties}
                className={column.links.length > 3 ? 'col-span-2 md:col-span-1' : undefined}
              >
                <h2 className="text-small font-bold text-fg-muted">{column.title}</h2>
                <ul className="mt-3">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={linkClass}>
                        <span className="link-underline">{link.label}</span>
                      </Link>
                    </li>
                  ))}
                  {column.consent ? (
                    <FooterConsentLinks
                      locale={locale}
                      as="li"
                      className={`${linkClass} cursor-pointer text-left`}
                      labelClassName="link-underline"
                    />
                  ) : null}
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
                      <a
                        href={url}
                        rel="me noopener noreferrer"
                        target="_blank"
                        className={linkClass}
                      >
                        <span className="link-underline">{t(key)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className="col-span-4 md:col-span-12 lg:col-span-6 lg:col-start-7">
              <p className="max-w-prose text-small text-fg">{content.disclosure.text}</p>
              <p className="mt-6 text-base text-fg-muted">{copyright}</p>
              <MotionControl withLabel className="mt-3" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
