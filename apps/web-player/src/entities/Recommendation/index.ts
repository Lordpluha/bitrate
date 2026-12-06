export type { RecommendedTracksKind } from '@/entities/Recommendation/api/client/getRecommendedTracks'
export { getRecommendedTracks } from '@/entities/Recommendation/api/client/getRecommendedTracks'
export type { RecommendedTrack } from '@/entities/Recommendation/api/client/recommendedTrack.schemas'
export { sendRecommendationEvents } from '@/entities/Recommendation/api/client/sendRecommendationEvents'
export {
  SIMILAR_TRACKS_LIMIT,
  useSimilarTracks,
} from '@/entities/Recommendation/api/client/useSimilarTracks'
export { reasonText } from '@/entities/Recommendation/lib/reasonText'
export type {
  RecommendationAction,
  RecommendationEvent,
  RecommendationSurface,
} from '@/entities/Recommendation/model/recommendationEvent'
export {
  createEventBuffer,
  MAX_EVENTS_PER_BATCH,
} from '@/entities/Recommendation/model/recommendationEventBuffer'
export {
  FLUSH_INTERVAL_MS,
  flushRecommendationEvents,
  reportRecommendationEvent,
} from '@/entities/Recommendation/model/recommendationReporter'
export { RecommendationReasonLine } from '@/entities/Recommendation/ui/RecommendationReasonLine'
