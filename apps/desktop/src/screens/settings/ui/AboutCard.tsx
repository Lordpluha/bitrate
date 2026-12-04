import { Button } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { isTauri } from '@tauri-apps/api/core'
import { useUpdateStore } from '@/features/app-update/model/useUpdateStore'
import { useUpdateText } from '@/features/app-update/model/useUpdateText'
import { UpdateAction } from '@/features/app-update/ui/UpdateAction'
import { useT } from '@/shared/i18n/useT'
import { getAppVersion } from '@/shared/native/updateCommands'
import { SettingRow } from './SettingRow'
import { SettingsCard } from './SettingsCard'

/** `About`: the installed version and updates. Only the native app has either. */
export const AboutCard = () => {
  const t = useT()
  const native = isTauri()
  const version = useQuery({
    queryKey: ['app', 'version'] as const,
    queryFn: getAppVersion,
    enabled: native,
    staleTime: Number.POSITIVE_INFINITY,
  })
  const text = useUpdateText()
  const offered = useUpdateStore((state) => state.version)
  const status = useUpdateStore((state) => state.status)
  const check = useUpdateStore((state) => state.check)
  if (!native) return null

  return (
    <SettingsCard title={t('updates.about.title')}>
      <SettingRow
        control={<span className="text-foreground text-sm tabular-nums">{version.data}</span>}
        id="app-version"
        label={t('updates.about.version')}
      />
      <SettingRow
        control={
          offered ? (
            <UpdateAction />
          ) : (
            <Button
              disabled={status === 'checking'}
              onClick={() => void check('manual')}
              size="sm"
              variant="outline"
            >
              {t('updates.about.check')}
            </Button>
          )
        }
        description={text ?? undefined}
        id="app-update"
        label={offered ? t('updates.title', { version: offered }) : t('updates.about.check')}
      />
    </SettingsCard>
  )
}
