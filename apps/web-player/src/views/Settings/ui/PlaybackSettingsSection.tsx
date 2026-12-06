'use client'

import { useSettingsStore } from '@entities/Settings'
import { SettingsRow, SettingsSwitch } from '@shared/ui'
import Link from 'next/link'
import { useUpdateMeSettings } from '@/entities/Me'
import { useAuth } from '@/shared/hooks'
import { useI18n } from '@/shared/i18n'
import { ROUTES } from '@/shared/routes'
import { SettingsSection } from '@/views/Settings/ui/controls/SettingsSection'

/** Autoplay and the taste picker (docs/specs/recommendations.md, stage 2). */
export const PlaybackSettingsSection = () => {
  const { t } = useI18n()
  const { isAuthenticated } = useAuth()
  const autoplay = useSettingsStore((state) => state.autoplay)
  const toggleSetting = useSettingsStore((state) => state.toggleSetting)
  const updateSettings = useUpdateMeSettings()

  const toggleAutoplay = () => {
    toggleSetting('autoplay')
    if (!isAuthenticated) return
    updateSettings.mutate(
      { autoplay: !autoplay },
      { onError: () => toggleSetting('autoplay') },
    )
  }

  return (
    <SettingsSection title={t('settings.playback')}>
      <SettingsRow
        description={t('settings.playback.autoplay.description')}
        label={t('settings.playback.autoplay')}
      >
        <SettingsSwitch
          ariaLabel={t('settings.playback.autoplay')}
          checked={autoplay}
          onChange={toggleAutoplay}
        />
      </SettingsRow>
      {isAuthenticated ? (
        <SettingsRow
          description={t('settings.playback.taste.description')}
          label={t('settings.playback.taste')}
        >
          <Link
            className="rounded-full px-4 py-1.5 text-sm font-semibold text-foreground ring-1 ring-border hover:bg-background-elevated"
            href={`${ROUTES.tastePicker}?from=settings`}
          >
            {t('settings.playback.taste.edit')}
          </Link>
        </SettingsRow>
      ) : null}
    </SettingsSection>
  )
}
