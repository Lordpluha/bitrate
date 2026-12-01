import { useMemo } from 'react'
import { useLanguageStore } from './useLanguageStore'

/** Counts in the interface language's grouping: 1,284,503 · 1 284 503. */
export const useFormatNumber = () => {
  const language = useLanguageStore((state) => state.language)
  return useMemo(() => new Intl.NumberFormat(language).format, [language])
}
