import { describe, expect, it } from '@jest/globals'
import { computeTrackSimilarity } from './co-listening-similarity'
import type { ListeningAffinity } from './listening-affinity'
import { SIMILARITY_PARAMS } from './similarity-params'

/** Every listener in `listeners` likes every track in `tracks` equally. */
const listened = (listeners: string[], tracks: string[], affinity = 1): ListeningAffinity[] =>
  listeners.flatMap((userId) => tracks.map((trackId) => ({ userId, trackId, affinity })))

const neighboursOf = (rows: ReturnType<typeof computeTrackSimilarity>, trackId: string) =>
  rows.filter((row) => row.trackId === trackId).map((row) => row.similarTrackId)

describe('computeTrackSimilarity', () => {
  it('links tracks the same listeners play, in both directions', () => {
    const rows = computeTrackSimilarity(listened(['u1', 'u2', 'u3'], ['a', 'b']))

    expect(neighboursOf(rows, 'a')).toEqual(['b'])
    expect(neighboursOf(rows, 'b')).toEqual(['a'])
    expect(rows[0]).toMatchObject({ coListeners: 3 })
  })

  it('needs more than one shared listener before two tracks count as similar', () => {
    const rows = computeTrackSimilarity(listened(['u1'], ['a', 'b']))

    expect(rows).toEqual([])
  })

  it('ranks the track shared by more listeners first', () => {
    const rows = computeTrackSimilarity([
      ...listened(['u1', 'u2', 'u3', 'u4'], ['a', 'b']),
      ...listened(['u5', 'u6'], ['a', 'c']),
    ])

    expect(neighboursOf(rows, 'a')).toEqual(['b', 'c'])
  })

  it('trusts the same overlap more when more listeners share it', () => {
    const few = computeTrackSimilarity(listened(['u1', 'u2'], ['a', 'b']))
    const many = computeTrackSimilarity(listened(['u1', 'u2', 'u3', 'u4', 'u5', 'u6'], ['a', 'b']))

    expect(many[0]?.score).toBeGreaterThan(few[0]?.score ?? 1)
    expect(many[0]?.score).toBeLessThanOrEqual(1)
  })

  it('weighs a pair down when one track is mostly played by other listeners', () => {
    const rows = computeTrackSimilarity([
      ...listened(['u1', 'u2'], ['a', 'b', 'c']),
      ...listened(['u3', 'u4', 'u5', 'u6'], ['c']),
    ])

    const score = (to: string) =>
      rows.find((row) => row.trackId === 'a' && row.similarTrackId === to)?.score ?? 0
    expect(score('b')).toBeGreaterThan(score('c'))
  })

  it('keeps only the closest neighbours of each track', () => {
    const tracks = Array.from({ length: SIMILARITY_PARAMS.maxNeighbours + 5 }, (_, i) => `t${i}`)

    const rows = computeTrackSimilarity(listened(['u1', 'u2'], tracks))

    expect(neighboursOf(rows, 't0')).toHaveLength(SIMILARITY_PARAMS.maxNeighbours)
  })

  it('returns nothing without listening', () => {
    expect(computeTrackSimilarity([])).toEqual([])
  })

  it('scores a pair by the cosine of unequal affinities, damped by shared listeners', () => {
    const rows = computeTrackSimilarity([
      { userId: 'u1', trackId: 'a', affinity: 1 },
      { userId: 'u1', trackId: 'b', affinity: 2 },
      { userId: 'u2', trackId: 'a', affinity: 2 },
      { userId: 'u2', trackId: 'b', affinity: 1 },
      { userId: 'u3', trackId: 'a', affinity: 3 },
    ])

    const cosine = (1 * 2 + 2 * 1) / Math.sqrt((1 + 4 + 9) * (4 + 1))
    expect(rows[0]?.score).toBeCloseTo(cosine * (2 / (2 + SIMILARITY_PARAMS.shrinkage)))
  })

  it('counts a pair once whatever order a listener played the tracks in', () => {
    const rows = computeTrackSimilarity([
      { userId: 'u1', trackId: 'a', affinity: 1 },
      { userId: 'u1', trackId: 'b', affinity: 1 },
      { userId: 'u2', trackId: 'b', affinity: 1 },
      { userId: 'u2', trackId: 'a', affinity: 1 },
    ])

    expect(rows.map(({ trackId, coListeners }) => [trackId, coListeners])).toEqual([
      ['a', 2],
      ['b', 2],
    ])
  })

  it('keeps the closest neighbour when the cut drops the rest, whatever the input order', () => {
    const rows = computeTrackSimilarity(
      [...listened(['u5', 'u6'], ['a', 'c']), ...listened(['u1', 'u2', 'u3', 'u4'], ['a', 'b'])],
      { ...SIMILARITY_PARAMS, maxNeighbours: 1 },
    )

    expect(neighboursOf(rows, 'a')).toEqual(['b'])
  })
})
