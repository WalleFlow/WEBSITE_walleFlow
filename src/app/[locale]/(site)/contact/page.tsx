import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { ContactChannels } from '@/components/forms/ContactChannels';
import { ContactForm } from '@/components/forms/ContactForm';
import { getContactFormStrings } from '@/components/forms/getContactFormStrings';
import { PageHero } from '@/components/site/PageHero';
import { getSection, getSettings } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'contact');
}

/**
 * Contact (plan phase 4): short forest hero, then cream. Columns 2–5: channels and the beta
 * note; columns 6–12: the lead form on a white card. Statically rendered; the form is the only
 * client island.
 */
export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const [hero, channels, betaNote, settings, strings, t] = await Promise.all([
    getSection('contact', 'hero', locale),
    getSection('contact', 'channels', locale),
    getSection('global', 'betaNote', locale),
    getSettings(),
    getContactFormStrings(locale),
    getTranslations({ locale, namespace: 'contact' }),
  ]);

  return (
    <>
      <PageHero title={hero.title} lead={hero.lead} />
      <section data-surface="cream" aria-label={strings.formLabel}>
        <div className="container-site py-[clamp(56px,9vw,144px)]">
          <div className="grid-site gap-y-12 lg:gap-y-0">
            <div className="col-span-4 ledger-pad md:col-span-10 lg:col-span-4 md:col-start-2 lg:col-start-2">
              <ContactChannels
                settings={settings}
                emailPrompt={channels.emailPrompt}
                betaNote={betaNote.text}
                labels={{
                  label: t('channels.label'),
                  whatsapp: t('channels.whatsapp'),
                  booking: t('channels.booking'),
                }}
              />
            </div>
            <div className="col-span-4 md:col-span-12 lg:col-span-7 lg:col-start-6">
              <div className="rounded-card border border-[color-mix(in_oklab,var(--color-forest)_8%,transparent)] bg-white p-5 shadow-[0_1px_0_rgb(255_255_255)_inset,0_40px_80px_-48px_color-mix(in_oklab,var(--color-forest)_45%,transparent)] min-[400px]:p-6 sm:p-10 xl:p-12">
                <ContactForm
                  strings={strings}
                  locale={locale}
                  turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd routeKey="contact" locale={locale} />
    </>
  );
}
