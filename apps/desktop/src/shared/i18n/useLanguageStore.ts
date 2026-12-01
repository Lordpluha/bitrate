import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { detectLanguage, isLanguage, type Language } from './languages'

type LanguageState = {
  language: Language
  setLanguage: (language: Language) => void
}

/** The interface language: the OS language on first launch, then the user's choice. */
export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: detectLanguage(),
      setLanguage: (language) => {
        document.documentElement.lang = language
        set({ language })
      },
    }),
    {
      name: 'bitrate-language',
      merge: (persisted, current) => {
        const stored = (persisted as Partial<LanguageState> | undefined)?.language
        return { ...current, language: isLanguage(stored) ? stored : current.language }
      },
      onRehydrateStorage: () => (state) => {
        if (state) document.documentElement.lang = state.language
      },
    },
  ),
)
