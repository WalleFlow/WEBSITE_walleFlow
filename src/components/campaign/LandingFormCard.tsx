import { ContactForm } from '@/components/forms/ContactForm';
import type { ContactFormStrings } from '@/components/forms/strings';

interface LandingFormCardProps {
  id: string;
  title: string;
  strings: ContactFormStrings;
  locale: 'en' | 'es';
  variant: 'short' | 'full';
  landingSlug: string;
  /** Localized thank-you path (redirect after a successful submission). */
  thankYouHref: string;
  turnstileSiteKey: string | null;
}

/**
 * The lead form on a white card (same material as /contact), with an anchor for the CTAs. On the
 * cream hero and closing section a hairline and a soft ambient shadow lift it; on forest the white
 * card stands out by itself (docs/02, "Revisión v3").
 */
export function LandingFormCard({
  id,
  title,
  strings,
  locale,
  variant,
  landingSlug,
  thankYouHref,
  turnstileSiteKey,
}: LandingFormCardProps) {
  const titleId = `${id}-title`;
  return (
    <section
      id={id}
      data-lp-form=""
      data-surface="white"
      aria-labelledby={titleId}
      className="rounded-card border border-hairline p-5 shadow-[0_1px_0_rgb(255_255_255)_inset,0_40px_80px_-48px_color-mix(in_oklab,var(--color-forest-abyss)_55%,transparent)] min-[400px]:p-6 sm:p-8"
    >
      <h2 id={titleId} className="mb-6 text-h3 text-fg-strong">
        {title}
      </h2>
      <ContactForm
        // The short form has no phone field: do not ship the calling-code options to the client.
        strings={variant === 'short' ? { ...strings, phoneCountries: [] } : strings}
        locale={locale}
        variant={variant}
        landingSlug={landingSlug}
        onSuccess={{ mode: 'redirect', href: thankYouHref }}
        turnstileSiteKey={turnstileSiteKey}
      />
    </section>
  );
}
