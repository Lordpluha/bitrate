import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { applyTheme } from './applyTheme'
import { DEFAULT_THEME, isTheme, type Theme } from './themes'

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

/** The chosen theme, remembered across launches and applied to the document on change. */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
    }),
    {
      name: 'bitrate-theme',
      merge: (persisted, current) => {
        const stored = (persisted as Partial<ThemeState> | undefined)?.theme
        return { ...current, theme: isTheme(stored) ? stored : DEFAULT_THEME }
      },
      onRehydrateStorage: () => (state) => applyTheme(state?.theme ?? DEFAULT_THEME),
    },
  ),
)
