import { useQuery } from '@tanstack/react-query'
import { settingsQuery } from '@/entities/settings/api/settingsQuery'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { AboutCard } from './ui/AboutCard'
import { AccountCard } from './ui/AccountCard'
import { AppearanceCard } from './ui/AppearanceCard'
import { AudioCard } from './ui/AudioCard'
import { PrivacyCards } from './ui/PrivacyCards'

const SKELETON_CARDS = ['c1', 'c2', 'c3', 'c4'] as const

/** `Settings`: account, audio, appearance and privacy, in the design's two columns. */
export const SettingsScreen = () => {
  const t = useT()
  const settings = useQuery(settingsQuery)

  return (
    <div className="flex flex-col gap-6 p-8">
      <h1 className="font-display font-semibold text-[34px] text-foreground">
        {t('settings.title')}
      </h1>
      <QueryBoundary
        error={(retry) => (
          <FailureState
            description={t('settings.errorDescription')}
            onRetry={retry}
            title={t('settings.errorTitle')}
          />
        )}
        loading={
          <div aria-busy="true" className="grid grid-cols-2 gap-5" role="status">
            <span className="sr-only">{t('common.loading')}</span>
            {SKELETON_CARDS.map((card) => (
              <SkeletonLine className="h-40 rounded-2xl" key={card} />
            ))}
          </div>
        }
        query={settings}
      >
        {(data) => (
          <div className="grid grid-cols-2 items-start gap-5">
            <div className="flex flex-col gap-5">
              <AccountCard />
              <AudioCard settings={data} />
              <AppearanceCard />
            </div>
            <div className="flex flex-col gap-5">
              <PrivacyCards settings={data} />
            </div>
          </div>
        )}
      </QueryBoundary>
      {/* Outside the boundary: an update may be what fixes settings that cannot load. */}
      <AboutCard />
    </div>
  )
}
