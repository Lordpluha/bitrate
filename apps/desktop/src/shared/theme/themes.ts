/** The design system's three themes; `dark` is the default palette on `:root`. */
export const THEMES = ['dark', 'light', 'dim'] as const

export type Theme = (typeof THEMES)[number]

export const DEFAULT_THEME: Theme = 'dark'

export const isTheme = (value: unknown): value is Theme => THEMES.some((theme) => theme === value)
