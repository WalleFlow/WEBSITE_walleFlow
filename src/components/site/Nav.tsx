import { ctaAttributes } from '@/lib/tracking/cta';
import { useTranslations } from 'next-intl';
import { Button } from './Button';
import { LangSwitch, type LangSwitchLabels } from './LangSwitch';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { NavShell } from './NavShell';
import { mainNav, mobileNav } from './navItems';

/** Floating glass navigation. Server-rendered; scroll, highlight, switch and menu are islands. */
export function Nav() {
  const t = useTranslations('nav');
  const common = useTranslations('common');
  const language = useTranslations('language');

  const langLabels: LangSwitchLabels = {
    label: language('label'),
    names: { en: language('en'), es: language('es') },
    short: { en: language('enShort'), es: language('esShort') },
  };

  return (
    <header>
      <NavShell>
        <Logo
          label={common('siteName')}
          tail={common('logotypeTail')}
          collapse
          className="mr-auto text-[1.625rem] lg:mr-6"
        />
        <NavLinks
          label={t('label')}
          items={mainNav.map((item) => ({ href: item.href, label: t(item.labelKey) }))}
          className="hidden lg:block"
        />
        <div className="ml-4 hidden lg:block">
          <LangSwitch labels={langLabels} />
        </div>
        <Button
          href="/contact"
          size="md"
          className="ml-2 max-[379px]:px-4 lg:ml-3"
          {...ctaAttributes('request_access', 'nav')}
        >
          {common('requestAccess')}
        </Button>
        <MobileMenu
          className="ml-1 lg:hidden"
          items={mobileNav.map((item) => ({ href: item.href, label: t(item.labelKey) }))}
          labels={{
            open: t('openMenu'),
            close: t('closeMenu'),
            title: t('menu'),
            navLabel: t('label'),
            cta: common('requestAccess'),
            betaNote: common('betaNote'),
            home: common('siteName'),
            logoTail: common('logotypeTail'),
          }}
          langLabels={langLabels}
        />
      </NavShell>
    </header>
  );
}
