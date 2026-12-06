import type { Candidate } from './candidate'

/** What a listener must not be offered. */
export type ServingFilter = {
  /** "Not interested" tracks, recently played tracks and the seed itself. */
  excludedTrackIds: ReadonlySet<string>
  /** "Not interested" artists. */
  excludedArtistIds: ReadonlySet<string>
  /** The listener turned explicit content off. */
  hideExplicit: boolean
}

export const EMPTY_FILTER: ServingFilter = {
  excludedTrackIds: new Set(),
  excludedArtistIds: new Set(),
  hideExplicit: false,
}

/** Drops candidates the listener must not be offered. */
export const filterCandidates = (candidates: readonly Candidate[], filter: ServingFilter) =>
  candidates.filter(
    (c) =>
      !(
        filter.excludedTrackIds.has(c.trackId) ||
        filter.excludedArtistIds.has(c.artistId) ||
        (filter.hideExplicit && c.explicit)
      ),
  )
