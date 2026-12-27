import type { PlayerTrack } from '@entities/Player'
import {
  getRecommendedTracks,
  type RecommendationSurface,
  reportRecommendationEvent,
} from '@entities/Recommendation'
import { getTrackById } from '@entities/Track'

/** Tracks fetched per batch: a station refills itself long before it runs dry. */
export const CONTINUATION_BATCH = 10

type LoadContinuationTracksInput = {
  /** Already in the list, so never added twice. */
  knownIds: ReadonlySet<string>
  seedTrackId: string
  surface: Extract<RecommendationSurface, 'RADIO' | 'AUTOPLAY'>
  /** Signed in: the API records what was offered (AC-12). */
  report: boolean
}

/**
 * The next tracks of a station or autoplay. The engine answers with ids and reasons; the player
 * needs full tracks, so each is loaded the way a single track is played elsewhere. A track that
 * fails to load is skipped rather than failing the whole batch.
 */
export const loadContinuationTracks = async ({
  knownIds,
  report,
  seedTrackId,
  surface,
}: LoadContinuationTracksInput): Promise<PlayerTrack[]> => {
  const recommended = await getRecommendedTracks({
    kind: 'radio',
    limit: CONTINUATION_BATCH,
    trackId: seedTrackId,
  })
  const fresh = recommended.filter((track) => !knownIds.has(track.id))
  const loaded = await Promise.allSettled(
    fresh.map((track) => getTrackById(track.id)),
  )
  const tracks: PlayerTrack[] = []
  loaded.forEach((result, position) => {
    const source = fresh[position]
    if (result.status !== 'fulfilled' || !source) return
    tracks.push(result.value)
    if (!report) return
    reportRecommendationEvent({
      event: {
        action: 'IMPRESSION',
        exploration: source.exploration,
        position,
        reasonKind: source.reason.kind,
        surface,
        trackId: source.id,
      },
    })
  })
  return tracks
}
