import { describe, expect, it } from '@jest/globals'
import type { Candidate, CandidateSource } from './candidate'
import { EMPTY_FILTER, filterCandidates } from './filter-candidates'
import { mergeCandidates } from './merge-candidates'
import { type RankOptions, rankCandidates } from './rank-candidates'

const candidate = (
  trackId: string,
  artistId: string,
  score: number,
  source: CandidateSource = 'SIMILAR',
): Candidate => ({
  trackId,
  artistId,
  explicit: false,
  source,
  score,
  reason:
    source === 'SIMILAR' ? { kind: 'SIMILAR_TO_TRACK', trackId: 'seed' } : { kind: 'POPULAR' },
})

const options = (overrides: Partial<RankOptions> = {}): RankOptions => ({
  limit: 10,
  maxPerArtist: 2,
  explorationShare: 0,
  diversity: 0,
  random: () => 0,
  ...overrides,
})

describe('mergeCandidates', () => {
  it('scales each source by its best score before comparing sources', () => {
    const merged = mergeCandidates([
      candidate('a', 'x', 0.2, 'SIMILAR'),
      candidate('b', 'y', 900, 'POPULAR'),
    ])

    expect(merged.map(({ trackId }) => trackId)).toEqual(['a', 'b'])
    expect(merged[0]?.score).toBe(1)
    expect(merged[1]?.score).toBeCloseTo(0.3)
  })

  it('adds up a track proposed by several sources and keeps the strongest reason', () => {
    const merged = mergeCandidates([
      candidate('a', 'x', 1, 'SIMILAR'),
      candidate('b', 'y', 1, 'SIMILAR'),
      candidate('b', 'y', 1, 'POPULAR'),
    ])

    expect(merged.map(({ trackId }) => trackId)).toEqual(['b', 'a'])
    expect(merged[0]?.reason.kind).toBe('SIMILAR_TO_TRACK')
    expect(merged[1]?.score).toBeCloseTo(1 / 1.3)
  })

  it('returns nothing for no candidates', () => {
    expect(mergeCandidates([])).toEqual([])
  })
})

describe('filterCandidates', () => {
  it('drops excluded tracks, excluded artists and, when asked, explicit tracks', () => {
    const explicit = { ...candidate('e', 'z', 1), explicit: true }
    const kept = filterCandidates(
      [candidate('a', 'x', 1), candidate('b', 'hidden', 1), candidate('played', 'y', 1), explicit],
      {
        excludedTrackIds: new Set(['played']),
        excludedArtistIds: new Set(['hidden']),
        hideExplicit: true,
      },
    )

    expect(kept.map(({ trackId }) => trackId)).toEqual(['a'])
  })

  it('keeps explicit tracks for a listener who allows them', () => {
    const explicit = { ...candidate('e', 'z', 1), explicit: true }

    expect(filterCandidates([explicit], EMPTY_FILTER)).toHaveLength(1)
  })
})

describe('rankCandidates', () => {
  it('shows an artist at most twice', () => {
    const ranked = rankCandidates(
      [
        candidate('a1', 'a', 1),
        candidate('a2', 'a', 0.9),
        candidate('a3', 'a', 0.8),
        candidate('b1', 'b', 0.1),
      ],
      options(),
    )

    expect(ranked.map(({ trackId }) => trackId)).toEqual(['a1', 'a2', 'b1'])
  })

  it('prefers a new artist over a slightly better track by one already shown', () => {
    const ranked = rankCandidates(
      [candidate('a1', 'a', 1), candidate('a2', 'a', 0.9), candidate('b1', 'b', 0.8)],
      options({ diversity: 0.3 }),
    )

    expect(ranked.map(({ trackId }) => trackId)).toEqual(['a1', 'b1', 'a2'])
  })

  it('stops at the limit', () => {
    const ranked = rankCandidates(
      ['a', 'b', 'c', 'd'].map((id) => candidate(id, id, 1)),
      options({ limit: 2 }),
    )

    expect(ranked).toHaveLength(2)
  })

  it('fills the exploration share with random leftovers spread through the list', () => {
    const pool = Array.from({ length: 20 }, (_, i) => candidate(`t${i}`, `artist${i}`, 1 - i / 20))
    const ranked = rankCandidates(pool, options({ explorationShare: 0.2, random: () => 0.99 }))

    expect(ranked).toHaveLength(10)
    expect(ranked.filter(({ exploration }) => exploration).map(({ trackId }) => trackId)).toEqual([
      't19',
      't18',
    ])
    expect(ranked.findIndex(({ exploration }) => exploration)).toBe(3)
    expect(ranked.at(-1)?.exploration).toBe(false)
    expect(ranked.slice(0, 3).map(({ trackId }) => trackId)).toEqual(['t0', 't1', 't2'])
  })

  it('returns fewer tracks when the candidates run out', () => {
    const ranked = rankCandidates([candidate('a', 'a', 1)], options({ explorationShare: 0.5 }))

    expect(ranked.map(({ trackId, exploration }) => [trackId, exploration])).toEqual([['a', false]])
  })
})
