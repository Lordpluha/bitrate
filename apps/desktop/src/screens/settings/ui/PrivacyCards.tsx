import type { Settings } from '@/entities/settings/api/settingsQuery'
import { useT } from '@/shared/i18n/useT'
import { SettingsCard } from './SettingsCard'
import { ToggleSetting } from './ToggleSetting'

export type PrivacyCardsProps = {
  settings: Settings
}

/** Listening activity, profile visibility and account privacy, as in the design's right column. */
export const PrivacyCards = ({ settings }: PrivacyCardsProps) => {
  const t = useT()

  return (
    <>
      <SettingsCard title={t('settings.activity.title')}>
        <ToggleSetting
          description={t('settings.activity.shareDescription')}
          label={t('settings.activity.share')}
          name="showListeningActivity"
          settings={settings}
        />
      </SettingsCard>
      <SettingsCard title={t('settings.visibility.title')}>
        <ToggleSetting
          description={t('settings.visibility.followersDescription')}
          label={t('settings.visibility.followers')}
          name="followersVisible"
          settings={settings}
        />
        <ToggleSetting
          description={t('settings.visibility.playlistsDescription')}
          label={t('settings.visibility.playlists')}
          name="publicPlaylistsOnProfile"
          settings={settings}
        />
      </SettingsCard>
      <SettingsCard title={t('settings.privacy.title')}>
        <ToggleSetting
          description={t('settings.privacy.explicitDescription')}
          label={t('settings.privacy.explicit')}
          name="explicitContent"
          settings={settings}
        />
        <ToggleSetting
          description={t('settings.privacy.privateSessionDescription')}
          label={t('settings.privacy.privateSession')}
          name="privateSession"
          settings={settings}
        />
      </SettingsCard>
    </>
  )
}
