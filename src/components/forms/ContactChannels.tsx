import { CalendarDays, MessageCircle } from 'lucide-react';
import type { SiteSettingsData } from '@/content/schema/settings';

interface ContactChannelsProps {
  settings: SiteSettingsData;
  /** `channels.emailPrompt` with `{email}` (content, editable in the admin). */
  emailPrompt: string;
  betaNote: string;
  labels: { label: string; whatsapp: string; booking: string };
}

export function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}`;
}

const pillClass =
  'inline-flex min-h-11 items-center gap-2.5 rounded-pill border border-[color-mix(in_oklab,var(--color-forest)_16%,transparent)] ' +
  'bg-[rgb(255_255_255/0.55)] px-5 text-ui font-bold text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.9)] ' +
  'transition-[background-color,border-color] duration-200 hover:border-[color-mix(in_oklab,var(--color-forest)_32%,transparent)] hover:bg-white';

/**
 * Contact channels column: email always (settings), WhatsApp and "Book a call" only when set,
 * then the beta note. Links carry `data-contact-channel` for the phase 5 event layer.
 */
export function ContactChannels({ settings, emailPrompt, betaNote, labels }: ContactChannelsProps) {
  const email = settings.emails.general;
  const [before, after] = emailPrompt.split('{email}');
  const extra = [
    settings.whatsapp
      ? { key: 'whatsapp', href: whatsappUrl(settings.whatsapp), label: labels.whatsapp, Icon: MessageCircle }
      : null,
    settings.bookingUrl
      ? { key: 'booking', href: settings.bookingUrl, label: labels.booking, Icon: CalendarDays }
      : null,
  ].filter((item) => item !== null);

  const emailLink = (
    <a
      href={`mailto:${email}`}
      data-contact-channel="email"
      className="link-underline mt-2 inline-block font-bold break-all text-forest"
    >
      {email}
    </a>
  );

  return (
    <div className="lg:sticky lg:top-[calc(var(--nav-offset)+2rem)]">
      <p className="text-lead text-fg">
        {after === undefined ? (
          emailPrompt
        ) : (
          <>
            <span className="block text-fg-muted">{before?.trim()}</span>
            <span className="text-h3 block">{emailLink}</span>
            {after.trim() ? <span className="block">{after.trim()}</span> : null}
          </>
        )}
      </p>
      {after === undefined ? <p className="text-h3 mt-2">{emailLink}</p> : null}

      {extra.length > 0 ? (
        <nav aria-label={labels.label} className="mt-8">
          <ul className="flex flex-wrap gap-3">
            {extra.map(({ key, href, label, Icon }) => (
              <li key={key}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-contact-channel={key}
                  className={pillClass}
                >
                  <Icon aria-hidden="true" className="size-[1.125rem]" strokeWidth={1.5} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <div className="mt-10 flex items-start gap-3.5 border-t border-hairline pt-8 lg:mt-14">
        <span aria-hidden="true" className="mt-[0.55em] size-2 shrink-0 rounded-full bg-teal" />
        <p className="text-body text-fg-muted">{betaNote}</p>
      </div>
    </div>
  );
}
