/** Interface languages, in the order the language switch lists them. */
export const LANGUAGES = ['en', 'uk', 'pl'] as const

export type Language = (typeof LANGUAGES)[number]

export const DEFAULT_LANGUAGE: Language = 'en'

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((language) => language === value)

/** The OS language when it is one we ship, otherwise English. */
export const detectLanguage = (): Language => {
  const preferred = navigator.language.slice(0, 2).toLowerCase()
  return isLanguage(preferred) ? preferred : DEFAULT_LANGUAGE
}
