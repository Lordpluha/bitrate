import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@shared/api/server', () => ({
  ServerApi: class {
    get = get
  },
}))

import { ApiRequestError } from '@shared/api/errors'
import { TrackServerApi } from './TrackApi.server'

const track = {
  artistId: 'ar1',
  cover: 'https://cdn.test/cover.png',
  createdAt: '2026-11-01T00:00:00.000Z',
  deletedAt: null,
  discNumber: 1,
  duration: 180,
  durationTicks: null,
  explicit: false,
  fragmentTimescale: null,
  id: 't1',
  isrc: null,
  language: null,
  lyrics: null,
  playCount: 3,
  popularity: 1,
  previewUrl: null,
  processingAttempts: 1,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  publishedAt: null,
  releaseDate: null,
  title: 'Track t1',
  trackNumber: 1,
  updatedAt: '2026-11-01T00:00:00.000Z',
}

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

describe('TrackServerApi.getLiked', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('reads the first hundred liked tracks', async () => {
    get.mockResolvedValue(answer(200, { data: [track] }))

    await expect(TrackServerApi.getLiked()).resolves.toEqual([track])
    expect(get).toHaveBeenCalledWith('/api/v1/tracks/liked', {
      params: { query: { page: 1, limit: 100 } },
    })
  })

  it('rejects with the response status when the API refuses', async () => {
    get.mockResolvedValue(answer(401, [track]))

    const error = await TrackServerApi.getLiked().catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 401 })
  })

  it('rejects with 502 when the body is empty', async () => {
    get.mockResolvedValue(answer(200))

    const error = await TrackServerApi.getLiked().catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 502 })
  })
})
