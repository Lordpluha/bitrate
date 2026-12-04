import { en, type Messages } from '../messages/en'
import type { Locale } from './locale'

type CatalogLoader = () => Promise<Messages>

/** English is the fallback for every key, so it always ships; the others load on demand. */
const loaded: Partial<Record<Locale, Messages>> = { en }

const loaders: Record<Locale, CatalogLoader> = {
  en: async () => en,
  pl: async () => (await import('../messages/pl')).pl,
  uk: async () => (await import('../messages/uk')).uk,
}

/** The locale's catalog, or English until `loadCatalog` has brought it in. */
export const catalogFor = (locale: Locale): Messages => loaded[locale] ?? en

export const isCatalogLoaded = (locale: Locale) => loaded[locale] !== undefined

/** Makes a locale's messages available to `createI18n`; a loaded one is not fetched again. */
export const loadCatalog = async (locale: Locale): Promise<void> => {
  loaded[locale] ??= await loaders[locale]()
}
