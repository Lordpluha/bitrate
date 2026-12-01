import type { ChangeEvent } from 'react'
import { type Settings, STREAMING_QUALITIES } from '@/entities/settings/api/settingsQuery'
import { useUpdateSettings } from '@/entities/settings/api/useUpdateSettings'
import { useT } from '@/shared/i18n/useT'
import { SettingRow } from './SettingRow'
import { SettingsCard } from './SettingsCard'
import { ToggleSetting } from './ToggleSetting'

export type AudioCardProps = {
  settings: Settings
}

type Quality = (typeof STREAMING_QUALITIES)[number]

const isQuality = (value: string): value is Quality =>
  STREAMING_QUALITIES.some((quality) => quality === value)

/** `Audio quality` and `Playback`: streaming quality, volume levelling and autoplay. */
export const AudioCard = ({ settings }: AudioCardProps) => {
  const t = useT()
  const update = useUpdateSettings()

  return (
    <SettingsCard title={t('settings.audio.title')}>
      <SettingRow
        control={
          <select
            aria-labelledby="streamingQuality-label"
            className="h-9 rounded-md border border-border bg-background px-3 text-foreground text-sm"
            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
              const value = event.target.value
              if (isQuality(value)) update.mutate({ streamingQuality: value })
            }}
            value={settings.streamingQuality}
          >
            {STREAMING_QUALITIES.map((quality) => (
              <option key={quality} value={quality}>
                {t(`settings.audio.qualities.${quality}`)}
              </option>
            ))}
          </select>
        }
        id="streamingQuality"
        label={t('settings.audio.quality')}
      />
      <ToggleSetting
        description={t('settings.audio.normalizeDescription')}
        label={t('settings.audio.normalize')}
        name="normalizeVolume"
        settings={settings}
      />
      <ToggleSetting
        description={t('settings.playback.autoplayDescription')}
        label={t('settings.playback.autoplay')}
        name="autoplay"
        settings={settings}
      />
    </SettingsCard>
  )
}
