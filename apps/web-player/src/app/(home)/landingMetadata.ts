import type { Locale } from '@shared/i18n'
import { LANDING_PATHS } from '@shared/routes'
import { buildEntityMetadata } from '@shared/utils/entityMetadata'
import type { Metadata } from 'next'

/** Open Graph wants a territory with the language. */
const OG_LOCALE = {
  en: 'en_US',
  pl: 'pl_PL',
  uk: 'uk_UA',
} as const satisfies Record<Locale, string>

/** Written for what people search in each language, so not word-for-word translations. */
const COPY = {
  en: {
    description:
      'Stream independent artists for free, with no ads and no card. Build playlists and see what your friends play, right in your browser.',
    title: 'Bitrate: free music streaming from independent artists',
  },
  pl: {
    description:
      'Słuchaj niezależnych artystów za darmo, bez reklam i bez karty. Twórz playlisty i sprawdzaj, czego słuchają znajomi, prosto w przeglądarce.',
    title: 'Bitrate: darmowa muzyka online od niezależnych artystów',
  },
  uk: {
    description:
      'Слухайте незалежних артистів безкоштовно, без реклами й без картки. Створюйте плейлисти й дивіться, що слухають друзі, просто в браузері.',
    title: 'Bitrate: слухати музику онлайн безкоштовно й без реклами',
  },
} as const satisfies Record<Locale, { description: string; title: string }>

/** The landing page's search and sharing metadata in one language, linked to the others. */
export const landingMetadata = (locale: Locale): Metadata => {
  const path = LANDING_PATHS[locale]
  const base = buildEntityMetadata({ ...COPY[locale], path })

  return {
    ...base,
    alternates: {
      canonical: path,
      languages: { ...LANDING_PATHS, 'x-default': LANDING_PATHS.en },
    },
    openGraph: { ...base.openGraph, locale: OG_LOCALE[locale] },
    /** The brand already opens the title; the template would repeat it. */
    title: { absolute: COPY[locale].title },
  }
}
