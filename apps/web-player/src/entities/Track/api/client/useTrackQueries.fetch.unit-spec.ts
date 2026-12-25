import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'
import { apiTrack, ok, page, refused } from './useTrackQueries.fixtures'

const api = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))

import {
  getAllLikedTracks,
  getAllTracksByArtist,
  getTrackById,
} from './useTrackQueries'

type PagedInit = { params: { query: { page: number } } }

const pagedBy = (pages: Record<number, unknown>) =>
  api.GET.mockImplementation((_path: string, init: PagedInit) =>
    Promise.resolve(ok(pages[init.params.query.page])),
  )

const statusOfFailure = (request: Promise<unknown>) =>
  request.then(
    () => undefined,
    (error: unknown) =>
      error instanceof ApiRequestError ? error.status : undefined,
  )

afterEach(() => {
  vi.clearAllMocks()
})

describe('getTrackById', () => {
  it('asks for that track and returns it normalized', async () => {
    api.GET.mockResolvedValue(ok(apiTrack('t1')))

    const track = await getTrackById('t1')

    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks/{id}', {
      params: { path: { id: 't1' } },
    })
    expect(track.id).toBe('t1')
    expect(track.title).toBe('Song t1')
  })

  it('throws the API status when the request is refused', async () => {
    api.GET.mockResolvedValue(refused(apiTrack('t1')))

    expect(await statusOfFailure(getTrackById('t1'))).toBe(503)
  })
})

describe('getAllTracksByArtist', () => {
  it('loads every page of the artist tracks in order', async () => {
    pagedBy({ 1: page(['t1', 't2'], 1, 150), 2: page(['t3'], 2, 150) })

    const tracks = await getAllTracksByArtist('artist-9')

    expect(tracks.map((track) => track.id)).toEqual(['t1', 't2', 't3'])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks', {
      params: { query: { artistId: 'artist-9', limit: 100, page: 1 } },
    })
    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks', {
      params: { query: { artistId: 'artist-9', limit: 100, page: 2 } },
    })
  })

  it('throws the API status when a page is refused', async () => {
    api.GET.mockResolvedValue(refused(page(['t1'], 1, 1)))

    expect(await statusOfFailure(getAllTracksByArtist('artist-9'))).toBe(503)
  })
})

describe('getAllLikedTracks', () => {
  it('loads every page of the liked tracks in order', async () => {
    pagedBy({ 1: page(['t1'], 1, 101), 2: page(['t2'], 2, 101) })

    const tracks = await getAllLikedTracks()

    expect(tracks.map((track) => track.id)).toEqual(['t1', 't2'])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks/liked', {
      params: { query: { limit: 100, page: 1 } },
    })
    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks/liked', {
      params: { query: { limit: 100, page: 2 } },
    })
  })

  it('throws the API status when a page is refused', async () => {
    api.GET.mockResolvedValue(refused(page(['t1'], 1, 1)))

    expect(await statusOfFailure(getAllLikedTracks())).toBe(503)
  })
})
