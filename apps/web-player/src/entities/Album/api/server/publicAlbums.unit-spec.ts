import { beforeEach, describe, expect, it, vi } from 'vitest'

const GET = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@shared/api/server', async () => {
  const { collectPages } = await import('@shared/api/server/collectPages')
  const { readPublic } = await import('@shared/api/server/readPublic')
  return { collectPages, publicServerClient: { GET }, readPublic }
})

import { getPublicAlbum, listPublicAlbums } from './publicAlbums'

const album = (id: string) => ({
  artistId: 'ar1',
  cover: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id,
  releaseDate: null,
  title: `Album ${id}`,
  updatedAt: '2026-11-01T00:00:00.000Z',
})

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

const page = (ids: string[], pageNumber: number, total: number) =>
  answer(200, { data: ids.map(album), limit: 100, page: pageNumber, total })

describe('getPublicAlbum', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it('reads the album, cached for five minutes', async () => {
    GET.mockResolvedValue(answer(200, album('al1')))

    await expect(getPublicAlbum('al1')).resolves.toEqual(album('al1'))
    expect(GET).toHaveBeenCalledWith('/api/v1/albums/{id}', {
      next: { revalidate: 300 },
      params: { path: { id: 'al1' } },
    })
  })

  it('returns null when there is no such album', async () => {
    GET.mockResolvedValue(answer(404))

    await expect(getPublicAlbum('al1')).resolves.toBeNull()
  })

  it('throws when the API fails, so the page is not a false 404', async () => {
    GET.mockResolvedValue(answer(503))

    await expect(getPublicAlbum('al1')).rejects.toThrow('503')
  })
})

describe('listPublicAlbums', () => {
  beforeEach(() => {
    GET.mockReset()
  })

  it("asks for one artist's albums, 100 per page, cached for five minutes", async () => {
    GET.mockResolvedValue(page(['al1'], 1, 1))

    await listPublicAlbums({ artistId: 'ar1', maxItems: 10 })

    expect(GET).toHaveBeenCalledWith('/api/v1/albums', {
      next: { revalidate: 300 },
      params: { query: { artistId: 'ar1', limit: 100, page: 1 } },
    })
  })

  it('collects the albums of every page it needs', async () => {
    GET.mockResolvedValueOnce(page(['al1', 'al2'], 1, 3)).mockResolvedValueOnce(
      page(['al3'], 2, 3),
    )

    const albums = await listPublicAlbums({ maxItems: 10 })

    expect(albums.map(({ id }) => id)).toEqual(['al1', 'al2', 'al3'])
    expect(GET).toHaveBeenLastCalledWith('/api/v1/albums', {
      next: { revalidate: 300 },
      params: { query: { artistId: undefined, limit: 100, page: 2 } },
    })
  })

  it('reads a list the API refuses as empty', async () => {
    GET.mockResolvedValue(answer(404))

    await expect(listPublicAlbums({ maxItems: 10 })).resolves.toEqual([])
  })

  it('throws when the API fails', async () => {
    GET.mockResolvedValue(answer(500))

    await expect(listPublicAlbums({ maxItems: 10 })).rejects.toThrow('500')
  })
})
