import { beforeEach, describe, expect, it, vi } from 'vitest'

const GET = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@shared/api/server', async () => {
  const { collectPages } = await import('@shared/api/server/collectPages')
  const { readPublic } = await import('@shared/api/server/readPublic')
  return { collectPages, publicServerClient: { GET }, readPublic }
})

import {
  getPublicArtist,
  getPublicArtistById,
  listPublicArtists,
} from './publicArtists'

const artist = (id: string) => ({
  avatar: null,
  backgroundImage: null,
  bio: null,
  id,
  monthlyListeners: null,
  username: `user-${id}`,
  verified: false,
})

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

const page = (ids: string[], pageNumber: number, total: number) =>
  answer(200, { data: ids.map(artist), limit: 100, page: pageNumber, total })

describe('getPublicArtist', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('reads the artist by username, cached for five minutes', async () => {
    GET.mockResolvedValue(answer(200, artist('ar1')))

    await expect(getPublicArtist('user-ar1')).resolves.toEqual(artist('ar1'))
    expect(GET).toHaveBeenCalledWith('/api/v1/artists/username/{username}', {
      next: { revalidate: 300 },
      params: { path: { username: 'user-ar1' } },
    })
  })

  it('returns null when there is no such artist', async () => {
    GET.mockResolvedValue(answer(404))

    await expect(getPublicArtist('ghost')).resolves.toBeNull()
  })
})

describe('getPublicArtistById', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('reads the artist by id, cached for five minutes', async () => {
    GET.mockResolvedValue(answer(200, artist('ar1')))

    await expect(getPublicArtistById('ar1')).resolves.toEqual(artist('ar1'))
    expect(GET).toHaveBeenCalledWith('/api/v1/artists/{id}', {
      next: { revalidate: 300 },
      params: { path: { id: 'ar1' } },
    })
  })

  it('throws when the API fails, so the page is not a false 404', async () => {
    GET.mockResolvedValue(answer(503))

    await expect(getPublicArtistById('ar1')).rejects.toThrow('503')
  })
})

describe('listPublicArtists', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('collects the artists of every page it needs, 100 per page', async () => {
    GET.mockResolvedValueOnce(page(['ar1', 'ar2'], 1, 3)).mockResolvedValueOnce(
      page(['ar3'], 2, 3),
    )

    const artists = await listPublicArtists(10)

    expect(artists.map(({ id }) => id)).toEqual(['ar1', 'ar2', 'ar3'])
    expect(GET).toHaveBeenNthCalledWith(1, '/api/v1/artists', {
      next: { revalidate: 300 },
      params: { query: { limit: 100, page: 1 } },
    })
    expect(GET).toHaveBeenLastCalledWith('/api/v1/artists', {
      next: { revalidate: 300 },
      params: { query: { limit: 100, page: 2 } },
    })
  })

  it('reads a list the API refuses as empty', async () => {
    GET.mockResolvedValue(answer(404))

    await expect(listPublicArtists(10)).resolves.toEqual([])
  })

  it('throws when the API fails', async () => {
    GET.mockResolvedValue(answer(500))

    await expect(listPublicArtists(10)).rejects.toThrow('500')
  })
})
