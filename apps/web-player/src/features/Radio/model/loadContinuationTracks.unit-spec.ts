import { beforeEach, describe, expect, it, vi } from 'vitest'

const remote = vi.hoisted(() => ({
  recommended: vi.fn(),
  report: vi.fn(),
  track: vi.fn(),
}))

vi.mock('@entities/Recommendation', () => ({
  getRecommendedTracks: remote.recommended,
  reportRecommendationEvent: remote.report,
}))
vi.mock('@entities/Track', () => ({ getTrackById: remote.track }))

import {
  CONTINUATION_BATCH,
  loadContinuationTracks,
} from './loadContinuationTracks'

const recommended = (id: string) => ({
  exploration: id === 'c',
  id,
  reason: { kind: 'SIMILAR_TO_TRACK' },
})

describe('loadContinuationTracks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    remote.recommended.mockResolvedValue(['a', 'b', 'c'].map(recommended))
    remote.track.mockImplementation(async (id: string) => ({ id }))
  })

  it('asks the station for the next batch seeded by the track', async () => {
    await loadContinuationTracks({
      knownIds: new Set(),
      report: false,
      seedTrackId: 'seed',
      surface: 'RADIO',
    })

    expect(remote.recommended).toHaveBeenCalledWith({
      kind: 'radio',
      limit: CONTINUATION_BATCH,
      trackId: 'seed',
    })
  })

  it('loads full tracks, skipping ones already in the list', async () => {
    const tracks = await loadContinuationTracks({
      knownIds: new Set(['b']),
      report: false,
      seedTrackId: 'seed',
      surface: 'AUTOPLAY',
    })

    expect(tracks.map(({ id }) => id)).toEqual(['a', 'c'])
    expect(remote.track).not.toHaveBeenCalledWith('b')
  })

  it('drops a track that fails to load instead of the whole batch', async () => {
    remote.track.mockImplementation(async (id: string) => {
      if (id === 'b') throw new Error('gone')
      return { id }
    })

    const tracks = await loadContinuationTracks({
      knownIds: new Set(),
      report: false,
      seedTrackId: 'seed',
      surface: 'RADIO',
    })

    expect(tracks.map(({ id }) => id)).toEqual(['a', 'c'])
  })

  it('records what was offered only for a signed-in listener', async () => {
    await loadContinuationTracks({
      knownIds: new Set(),
      report: false,
      seedTrackId: 'seed',
      surface: 'RADIO',
    })
    expect(remote.report).not.toHaveBeenCalled()

    await loadContinuationTracks({
      knownIds: new Set(),
      report: true,
      seedTrackId: 'seed',
      surface: 'AUTOPLAY',
    })

    expect(remote.report).toHaveBeenCalledTimes(3)
    expect(remote.report).toHaveBeenLastCalledWith({
      event: {
        action: 'IMPRESSION',
        exploration: true,
        position: 2,
        reasonKind: 'SIMILAR_TO_TRACK',
        surface: 'AUTOPLAY',
        trackId: 'c',
      },
    })
  })
})
