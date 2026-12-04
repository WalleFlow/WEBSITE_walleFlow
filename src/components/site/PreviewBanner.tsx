import { getTranslations } from 'next-intl/server';
import type { AppLocale } from '@/lib/i18n/routing';
import { isPreviewRequest } from '@/lib/content/preview';

/** Leaves Draft Mode (POST, see src/app/api/admin/preview/exit/route.ts). */
const EXIT_ROUTE = '/api/admin/preview/exit';

/**
 * Admin preview notice (Draft Mode). Renders nothing for visitors and during the static build:
 * `draftMode()` does not opt the page into dynamic rendering. When the admin preview is on, a
 * small fixed pill says drafts are visible and offers a POST button that leaves preview.
 */
export async function PreviewBanner({ locale }: { locale: AppLocale }) {
  if (!(await isPreviewRequest())) return null;
  const t = await getTranslations({ locale, namespace: 'preview' });

  return (
    <aside
      aria-label={t('label')}
      data-surface="deep"
      data-testid="preview-banner"
      className="fixed top-[max(12px,env(safe-area-inset-top))] left-1/2 z-70 flex w-[min(calc(100%-24px),34rem)] -translate-x-1/2 flex-wrap items-center gap-x-4 gap-y-2 rounded-glass border border-hairline bg-forest-deep px-4 py-3 text-small text-fg shadow-lg"
    >
      <p className="min-w-0 flex-1">
        <strong className="font-bold text-fg-strong">{t('label')}.</strong> {t('body')}
      </p>
      <form action={EXIT_ROUTE} method="post">
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-pill border border-hairline px-4 font-bold text-fg-strong transition-colors duration-200 hover:bg-[rgb(255_255_255/0.1)]"
        >
          {t('exit')}
        </button>
      </form>
    </aside>
  );
}
