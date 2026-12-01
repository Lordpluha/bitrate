import { cn } from '@bitrate/ui-react'
import { useT } from '@/shared/i18n/useT'
import { THEMES } from '@/shared/theme/themes'
import { useThemeStore } from '@/shared/theme/useThemeStore'

/** Dark, Light or Dim — the design system's three themes, applied at once. */
export const ThemeSwitch = () => {
  const t = useT()
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  return (
    <fieldset className="flex gap-1 rounded-lg bg-muted p-1">
      <legend className="sr-only">{t('shell.menu.theme')}</legend>
      {THEMES.map((option) => (
        <button
          aria-pressed={theme === option}
          className={cn(
            'flex-1 rounded-md px-2 py-1 text-xs transition-colors',
            theme === option
              ? 'bg-background font-semibold text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
          key={option}
          onClick={() => setTheme(option)}
          type="button"
        >
          {t(`shell.themes.${option}`)}
        </button>
      ))}
    </fieldset>
  )
}
