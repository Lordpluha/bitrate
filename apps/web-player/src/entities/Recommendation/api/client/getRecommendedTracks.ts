import {
  type RecommendedTrack,
  recommendedTracksSchema,
} from '@/entities/Recommendation/api/client/recommendedTrack.schemas'
import { clientFetchClient } from '@/shared/api/client'
import { ensureOkResponse } from '@/shared/api/errors'

/** `similar`: tracks like the seed; `radio`: a longer station seeded by it. */
export type RecommendedTracksKind = 'radio' | 'similar'

type GetRecommendedTracksInput = {
  kind: RecommendedTracksKind
  limit: number
  trackId: string
}

/** Tracks the co-listening engine recommends next to a seed track. */
export const getRecommendedTracks = async ({
  kind,
  limit,
  trackId,
}: GetRecommendedTracksInput): Promise<RecommendedTrack[]> => {
  const init = { params: { path: { trackId }, query: { limit } } }
  const { data, response } =
    kind === 'radio'
      ? await clientFetchClient.GET(
          '/api/v1/recommendations/tracks/{trackId}/radio',
          init,
        )
      : await clientFetchClient.GET(
          '/api/v1/recommendations/tracks/{trackId}/similar',
          init,
        )
  ensureOkResponse(response, `Failed to load ${kind} tracks`)
  return recommendedTracksSchema.parse(data)
}
