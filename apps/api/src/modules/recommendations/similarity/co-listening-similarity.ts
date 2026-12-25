import type { ListeningAffinity } from './listening-affinity'
import { SIMILARITY_PARAMS, type SimilarityParams } from './similarity-params'

/** One stored neighbour: `similarTrackId` is played by the listeners of `trackId`. */
export type TrackSimilarityRow = {
  trackId: string
  similarTrackId: string
  /** Between 0 and 1; higher is closer. */
  score: number
  coListeners: number
}

type PairTotals = { dot: number; coListeners: number }

const groupByListener = (affinities: readonly ListeningAffinity[]) => {
  const byListener = new Map<string, ListeningAffinity[]>()
  for (const row of affinities) {
    const tracks = byListener.get(row.userId) ?? []
    tracks.push(row)
    byListener.set(row.userId, tracks)
  }
  return byListener.values()
}

const closestFirst = (rows: TrackSimilarityRow[], maxNeighbours: number) => {
  const byTrack = new Map<string, TrackSimilarityRow[]>()
  for (const row of rows) {
    const neighbours = byTrack.get(row.trackId) ?? []
    neighbours.push(row)
    byTrack.set(row.trackId, neighbours)
  }
  return [...byTrack.values()].flatMap((neighbours) =>
    neighbours
      .sort((a, b) => b.score - a.score || a.similarTrackId.localeCompare(b.similarTrackId))
      .slice(0, maxNeighbours),
  )
}

/**
 * Item-to-item similarity from co-listening: the cosine of two tracks' listener affinities,
 * damped while few listeners share them. Each track keeps its closest neighbours, and every pair
 * is stored in both directions so a lookup needs one index.
 */
export const computeTrackSimilarity = (
  affinities: readonly ListeningAffinity[],
  { minCoListeners, shrinkage, maxNeighbours }: SimilarityParams = SIMILARITY_PARAMS,
): TrackSimilarityRow[] => {
  const norms = new Map<string, number>()
  const pairs = new Map<string, PairTotals>()

  for (const tracks of groupByListener(affinities)) {
    for (const [i, a] of tracks.entries()) {
      norms.set(a.trackId, (norms.get(a.trackId) ?? 0) + a.affinity ** 2)
      for (const b of tracks.slice(i + 1)) {
        const [first, second] = a.trackId < b.trackId ? [a, b] : [b, a]
        const key = `${first.trackId}|${second.trackId}`
        const totals = pairs.get(key) ?? { dot: 0, coListeners: 0 }
        totals.dot += a.affinity * b.affinity
        totals.coListeners += 1
        pairs.set(key, totals)
      }
    }
  }

  const rows: TrackSimilarityRow[] = []
  for (const [key, { dot, coListeners }] of pairs) {
    if (coListeners < minCoListeners) continue
    const [trackA = '', trackB = ''] = key.split('|')
    const cosine = dot / Math.sqrt((norms.get(trackA) ?? 1) * (norms.get(trackB) ?? 1))
    const score = cosine * (coListeners / (coListeners + shrinkage))
    rows.push(
      { trackId: trackA, similarTrackId: trackB, score, coListeners },
      { trackId: trackB, similarTrackId: trackA, score, coListeners },
    )
  }
  return closestFirst(rows, maxNeighbours)
}
