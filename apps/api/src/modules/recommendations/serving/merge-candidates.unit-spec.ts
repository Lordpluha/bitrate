import { describe, expect, it } from '@jest/globals'
import type { Candidate, CandidateSource } from './candidate'
import { mergeCandidates } from './merge-candidates'

const candidate = (trackId: string, source: CandidateSource, score: number): Candidate => ({
  trackId,
  artistId: `artist-${trackId}`,
  explicit: false,
  source,
  score,
  reason: { kind: 'POPULAR' },
})

describe('mergeCandidates edge cases', () => {
  it('keeps the first source when two contribute equally to a track', () => {
    const [shared] = mergeCandidates([
      candidate('lead', 'SIMILAR', 1),
      /** 0.3 of the best similar score, times weight 1 … */
      candidate('shared', 'SIMILAR', 0.3),
      /** … equals the best popular score times weight 0.3. */
      candidate('shared', 'POPULAR', 5),
    ]).filter(({ trackId }) => trackId === 'shared')

    expect(shared?.source).toBe('SIMILAR')
  })

  it('scores a source whose tracks all score zero as zero, not NaN', () => {
    const merged = mergeCandidates([candidate('a', 'POPULAR', 0), candidate('b', 'POPULAR', 0)])

    expect(merged.map(({ score }) => score)).toEqual([0, 0])
    expect(merged.map(({ trackId }) => trackId)).toEqual(['a', 'b'])
  })
})
