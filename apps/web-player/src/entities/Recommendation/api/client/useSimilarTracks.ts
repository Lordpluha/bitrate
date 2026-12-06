'use client'

import { useQuery } from '@tanstack/react-query'
import { getRecommendedTracks } from '@/entities/Recommendation/api/client/getRecommendedTracks'
import { apiQueryKeys } from '@/shared/api/queryKeys'

/** How many similar tracks the now-playing view lists. */
export const SIMILAR_TRACKS_LIMIT = 10

type UseSimilarTracksInput = { trackId: string | null }

/** Tracks the same listeners play, for the now-playing view. */
export const useSimilarTracks = ({ trackId }: UseSimilarTracksInput) =>
  useQuery({
    enabled: Boolean(trackId),
    queryFn: () =>
      getRecommendedTracks({
        kind: 'similar',
        limit: SIMILAR_TRACKS_LIMIT,
        trackId: trackId ?? '',
      }),
    queryKey: apiQueryKeys.discovery.similarTracks(trackId ?? ''),
    staleTime: 10 * 60 * 1000,
  })
