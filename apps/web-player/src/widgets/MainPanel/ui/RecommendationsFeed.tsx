'use client'

import { useRecommendationsFeed } from '@/entities/Discovery'
import { reportRecommendationEvent } from '@/entities/Recommendation'
import { usePlayCollection } from '@/features/PlayCollection'
import { MediaRow, mapDiscoveryFeedItem } from '@/features/Search'
import { useAuth } from '@/shared/hooks'
import { useI18n } from '@/shared/i18n'
import { ErrorState } from '@/shared/ui/ErrorState'
import { useReportFeedImpressions } from '@/widgets/MainPanel/model/useReportFeedImpressions'

export const RecommendationsFeed = () => {
  const { t } = useI18n()
  const recommendations = useRecommendationsFeed()
  const playCollection = usePlayCollection()
  const { isAuthenticated } = useAuth()
  useReportFeedImpressions({
    enabled: isAuthenticated,
    sections: recommendations.data?.sections,
  })

  if (recommendations.isPending) {
    return (
      <div
        aria-label={t('main.loadingRecommendations')}
        className="flex flex-col gap-7"
        role="status"
      >
        <div className="h-56 animate-pulse rounded-md bg-surface" />
        <div className="h-56 animate-pulse rounded-md bg-surface" />
      </div>
    )
  }

  if (recommendations.isError) {
    return (
      <ErrorState
        description={t('main.recommendationsFailed')}
        onRetry={() => void recommendations.refetch()}
        title={t('main.recommendationsUnavailable')}
      />
    )
  }

  return (
    <div className="flex flex-col gap-7">
      {recommendations.data.sections.map((section) => (
        <MediaRow
          items={section.items.map((item) =>
            mapDiscoveryFeedItem(section.id, item),
          )}
          key={section.id}
          onPlayItem={(item) => {
            if (!item.playKind) return
            if (isAuthenticated && item.reason) {
              reportRecommendationEvent({
                event: {
                  action: 'PLAY',
                  exploration: item.exploration,
                  position: section.items.findIndex(({ id }) => id === item.id),
                  reasonKind: item.reason.kind,
                  surface: 'FEED',
                  trackId: item.id,
                },
              })
            }
            void playCollection({
              id: item.id,
              kind: item.playKind,
              title: item.title,
            })
          }}
          title={section.title}
        />
      ))}
    </div>
  )
}
