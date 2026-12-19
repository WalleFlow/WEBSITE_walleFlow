import { useTranslations } from 'next-intl';

/** First focusable element of every page; visible only while focused. */
export function SkipLink() {
  const t = useTranslations('common');

  return (
    <a
      href="#main"
      // The page is cream: the link is dark glass, so it resolves the forest tokens (like the nav).
      data-surface="forest"
      className={
        'glass [--glass-alpha:92%] fixed top-4 left-(--spacing-gutter) z-50 flex h-11 items-center rounded-pill px-5 text-ui font-bold text-fg-strong ' +
        'not-focus:pointer-events-none not-focus:-translate-y-[200%] not-focus:opacity-0'
      }
    >
      {t('skipToContent')}
    </a>
  );
}
