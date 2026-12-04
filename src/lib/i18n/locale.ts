import { hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing, type AppLocale } from './routing';

/** Validates the `[locale]` route param; renders the localized 404 when it is unknown. */
export function resolveLocale(param: string): AppLocale {
  if (!hasLocale(routing.locales, param)) notFound();
  return param;
}
