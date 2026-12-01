import { useQuery } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { feedQuery } from '@/entities/discovery/api/feedQuery'
import { useT } from '@/shared/i18n/useT'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { HomeContent } from './ui/HomeContent'
import { HomeSkeleton } from './ui/HomeSkeleton'

/** `Home`: the listener's recommendations feed. */
export const HomeScreen = () => {
  const t = useT()
  const feed = useQuery(feedQuery)

  return (
    <QueryBoundary
      error={(retry) => (
        <StateMessage
          action={{ label: t('common.retry'), onClick: retry }}
          className="h-full"
          description={t('content.home.errorDescription')}
          icon={TriangleAlert}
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
