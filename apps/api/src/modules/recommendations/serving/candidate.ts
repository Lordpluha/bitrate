/** Where a recommended track came from. */
export type CandidateSource =
  | 'SIMILAR'
  | 'FOLLOWED_ARTIST'
  | 'PICKED_GENRE'
  | 'FRIENDS'
  | 'FRESH'
  | 'POPULAR'

/** Why a track is recommended; the client turns it into "Because you played …" and the like. */
export type RecommendationReason =
  | { kind: 'SIMILAR_TO_TRACK'; trackId: string }
  | { kind: 'FOLLOWED_ARTIST'; artistId: string }
  | { kind: 'PICKED_GENRE'; genreId: string }
  | { kind: 'FRIENDS_LISTENING'; friends: number }
  | { kind: 'NEW_RELEASE' }
  | { kind: 'POPULAR' }

/** One track a source proposes. `score` is only comparable within the same source. */
export type Candidate = {
  trackId: string
  artistId: string
  explicit: boolean
  source: CandidateSource
  score: number
  reason: RecommendationReason
}

/** A candidate placed in the final list; `exploration` marks a deliberately less certain pick. */
export type RankedCandidate = Candidate & { exploration: boolean }

/** Raw row every candidate query returns. */
export type CandidateRow = { trackId: string; artistId: string; explicit: boolean; score: number }
