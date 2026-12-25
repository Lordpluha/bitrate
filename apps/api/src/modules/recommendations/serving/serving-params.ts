import type { CandidateSource } from './candidate'

/**
 * Serving constants (docs/specs/recommendations.md, stage 2). They stay in code until the admin
 * tuning tile of stage 6.
 */
export const SERVING_PARAMS = {
  /** Strongest recent tracks a listener's similar-track candidates start from. */
  seedTracks: 20,
  seedWindowDays: 90,
  /** Most candidates one source contributes. */
  perSourceLimit: 200,
  /** A followed artist's release this recent counts three times its popularity. */
  followedReleaseWindowDays: 30,
  followedReleaseBoost: 3,
  friendsWindowDays: 14,
  freshWindowDays: 14,
  /** Tracks played this recently are left out of the personal list. */
  recentlyPlayedDays: 2,
  maxPerArtist: 2,
  /** Share of the list given to less certain picks, so taste does not narrow over time. */
  explorationShare: 0.15,
  /** Weight of variety against relevance when ordering (maximal marginal relevance). */
  diversity: 0.3,
} as const

/** How much each source counts once its scores are scaled to 0..1. */
export const SOURCE_WEIGHTS: Readonly<Record<CandidateSource, number>> = {
  SIMILAR: 1,
  FOLLOWED_ARTIST: 0.8,
  PICKED_GENRE: 0.5,
  FRIENDS: 0.6,
  FRESH: 0.4,
  POPULAR: 0.3,
}
