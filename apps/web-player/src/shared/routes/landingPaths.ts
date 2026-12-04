import type { Locale } from '@/shared/i18n'
import { ROUTES } from './routes'

/** The landing page's URL in each language; the only page whose URL decides the language. */
export const LANDING_PATHS = {
  en: ROUTES.landing,
  pl: '/pl',
  uk: '/uk',
} as const satisfies Record<Locale, string>

/**
 * The language a URL fixes; null when the visitor's settings decide. That includes `/`, which
 * is served in English and follows the visitor's language in the browser.
 */
export const getPathLocale = (pathname: string): Locale | null => {
  if (pathname === LANDING_PATHS.pl) return 'pl'
  if (pathname === LANDING_PATHS.uk) return 'uk'
  return null
}
