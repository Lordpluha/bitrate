import type { RecommendationEvent } from '@/entities/Recommendation/model/recommendationEvent'
import { clientFetchClient } from '@/shared/api/client'
import { ensureOkResponse } from '@/shared/api/errors'

type SendRecommendationEventsInput = { events: RecommendationEvent[] }

/** Sends one batch of impressions and actions (at most `MAX_EVENTS_PER_BATCH`). */
export const sendRecommendationEvents = async ({
  events,
}: SendRecommendationEventsInput) => {
  const { response } = await clientFetchClient.POST(
    '/api/v1/me/recommendation-events',
    { body: { events } },
  )
  ensureOkResponse(response, 'Failed to record recommendation events')
}
