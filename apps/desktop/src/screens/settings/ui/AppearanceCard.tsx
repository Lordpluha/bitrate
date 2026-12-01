import type { ChangeEvent } from 'react'
import { useUpdateSettings } from '@/entities/settings/api/useUpdateSettings'
import { ThemeSwitch } from '@/features/theme-switch/ThemeSwitch'
import { isLanguage, LANGUAGES } from '@/shared/i18n/languages'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useT } from '@/shared/i18n/useT'
import { SettingRow } from './SettingRow'
import { SettingsCard } from './SettingsCard'

/**
 * Theme and interface language. Both apply on this computer at once (so the app starts in
 * them); the language is also saved to the account for other devices.
 */
export const AppearanceCard = () => {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const setLanguage = useLanguageStore((state) => state.setLanguage)
  const update = useUpdateSettings()

  return (
    <SettingsCard deviceOnly title={t('settings.appearance.title')}>
      <SettingRow control={<ThemeSwitch />} id="theme" label={t('settings.appearance.theme')} />
      <SettingRow
        control={
          <select
            aria-describedby="language-description"
            aria-labelledby="language-label"
            className="h-9 rounded-md border border-border bg-background px-3 text-foreground text-sm"
            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
              const next = event.target.value
              if (!isLanguage(next)) return
              setLanguage(next)
              update.mutate({ language: next })
            }}
            value={language}
          >
            {LANGUAGES.map((option) => (
              <option key={option} lang={option} value={option}>
                {t(`settings.appearance.languages.${option}`)}
              </option>
            ))}
          </select>
        }
        description={t('settings.appearance.languageDescription')}
        id="language"
        label={t('settings.appearance.language')}
      />
    </SettingsCard>
  )
}
