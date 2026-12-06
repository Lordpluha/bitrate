/** Where a recommended track was shown (`RecommendationSurface`). */
export type RecommendationSurface = 'FEED' | 'SIMILAR' | 'RADIO' | 'AUTOPLAY'

/** What the listener did with it (`RecommendationAction`). */
export type RecommendationAction = 'IMPRESSION' | 'PLAY' | 'SAVE' | 'DISMISS'

/** One impression of, or action on, a recommended track, as the API records it. */
export type RecommendationEvent = {
  action: RecommendationAction
  exploration?: boolean
  occurredAt: string
  position: number
  reasonKind?: string
  surface: RecommendationSurface
  trackId: string
}
