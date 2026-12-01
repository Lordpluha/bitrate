import { useMemo } from 'react'
import { useLanguageStore } from './useLanguageStore'

/** `standard`: 1,284,503 · 1 284 503; `compact`: 9.8M · 9,8 млн. */
export type NumberNotation = 'standard' | 'compact'

/** Counts in the interface language's grouping and abbreviations. */
export const useFormatNumber = (notation: NumberNotation = 'standard') => {
  const language = useLanguageStore((state) => state.language)
  return useMemo(
    () => new Intl.NumberFormat(language, { notation, maximumFractionDigits: 1 }).format,
    [language, notation],
  )
}
