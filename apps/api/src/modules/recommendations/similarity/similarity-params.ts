/**
 * How co-listening similarity is computed (docs/specs/recommendations.md, stage 2). Constants
 * until the admin tuning tile (stage 6) makes them adjustable.
 */
export const SIMILARITY_PARAMS = {
  /** A skip before this point says the listener did not want the track. */
  earlySkipMs: 30_000,
  /** The listener's strongest tracks that take part; bounds the pairs one listener adds. */
  maxTracksPerListener: 100,
  /** Two tracks need this many listeners in common before they count as similar. */
  minCoListeners: 2,
  /**
   * Damps scores resting on few shared listeners: a pair shared by n listeners keeps n/(n+5)
   * of its score, so two listeners alone cannot make two tracks look identical.
   */
  shrinkage: 5,
  /** Neighbours kept per track. */
  maxNeighbours: 50,
} as const

export type SimilarityParams = { readonly [K in keyof typeof SIMILARITY_PARAMS]: number }
