import { useQuery } from '@tanstack/react-query'
import { feedQuery } from '@/entities/discovery/api/feedQuery'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { HomeContent } from './ui/HomeContent'
import { HomeSkeleton } from './ui/HomeSkeleton'

/** `Home`: the listener's recommendations feed. */
export const HomeScreen = () => {
  const t = useT()
  const feed = useQuery(feedQuery)

  return (
    <QueryBoundary
      error={(retry) => (
        <FailureState
          description={t('content.home.errorDescription')}
          homeLink={false}
          onRetry={retry}
          title={t('content.home.errorTitle')}
        />
      )}
      loading={<HomeSkeleton />}
      query={feed}
    >
      {(sections) => <HomeContent sections={sections} />}
    </QueryBoundary>
  )
}
