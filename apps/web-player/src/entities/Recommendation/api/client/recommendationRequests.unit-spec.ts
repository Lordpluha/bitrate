import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: api }))

import { getRecommendedTracks } from './getRecommendedTracks'
import { sendRecommendationEvents } from './sendRecommendationEvents'

const track = {
  artist: { id: 'a1', username: 'nova' },
  artistId: 'a1',
  cover: null,
  duration: 200,
  exploration: false,
  explicit: false,
  id: 't1',
  reason: { kind: 'SIMILAR_TO_TRACK', label: 'Seed', trackId: 's1' },
  title: 'Night Drive',
}
const ok = { ok: true, status: 200 }

describe('getRecommendedTracks', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['radio', '/api/v1/recommendations/tracks/{trackId}/radio'],
    ['similar', '/api/v1/recommendations/tracks/{trackId}/similar'],
  ] as const)('asks the %s endpoint for the seed', async (kind, path) => {
    api.GET.mockResolvedValue({ data: [track], response: ok })

    const tracks = await getRecommendedTracks({
      kind,
      limit: 10,
      trackId: 's1',
    })

    expect(api.GET).toHaveBeenCalledWith(path, {
      params: { path: { trackId: 's1' }, query: { limit: 10 } },
    })
    expect(tracks).toEqual([track])
  })

  it('fails when the API refuses', async () => {
    api.GET.mockResolvedValue({
      data: undefined,
      response: { ok: false, status: 404 },
    })

    await expect(
      getRecommendedTracks({ kind: 'radio', limit: 10, trackId: 'gone' }),
    ).rejects.toThrow()
  })

  it('rejects an answer without a reason', async () => {
    api.GET.mockResolvedValue({
      data: [{ ...track, reason: undefined }],
      response: ok,
    })

    await expect(
      getRecommendedTracks({ kind: 'similar', limit: 10, trackId: 's1' }),
    ).rejects.toThrow()
  })
})

describe('sendRecommendationEvents', () => {
  beforeEach(() => vi.clearAllMocks())

  const events = [
    {
      action: 'IMPRESSION' as const,
      occurredAt: '2026-12-06T12:00:00.000Z',
      position: 0,
      surface: 'FEED' as const,
      trackId: 't1',
    },
  ]

  it('posts the batch as it is', async () => {
    api.POST.mockResolvedValue({ response: { ok: true, status: 204 } })

    await sendRecommendationEvents({ events })

    expect(api.POST).toHaveBeenCalledWith('/api/v1/me/recommendation-events', {
      body: { events },
    })
  })

  it('fails when the API refuses the batch', async () => {
    api.POST.mockResolvedValue({ response: { ok: false, status: 400 } })

    await expect(sendRecommendationEvents({ events })).rejects.toThrow()
  })
})
