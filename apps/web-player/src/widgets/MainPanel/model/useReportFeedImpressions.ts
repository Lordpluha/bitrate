'use client'

import { useEffect } from 'react'
import type { RecommendationsFeed } from '@/entities/Discovery'
import { reportRecommendationEvent } from '@/entities/Recommendation'

type UseReportFeedImpressionsInput = {
  enabled: boolean
  sections: RecommendationsFeed['sections'] | undefined
}

/**
 * Records every recommended track the feed shows, once per answer. Only co-listening items carry
 * a reason; the genre feed's items are not recommendations and are not recorded.
 */
export const useReportFeedImpressions = ({
  enabled,
  sections,
}: UseReportFeedImpressionsInput) => {
  useEffect(() => {
    if (!enabled || !sections) return
    for (const section of sections) {
      section.items.forEach((item, position) => {
        if (!item.reason) return
        reportRecommendationEvent({
          event: {
            action: 'IMPRESSION',
            exploration: item.exploration,
            position,
            reasonKind: item.reason.kind,
            surface: 'FEED',
            trackId: item.id,
          },
        })
      })
    }
  }, [enabled, sections])
}
