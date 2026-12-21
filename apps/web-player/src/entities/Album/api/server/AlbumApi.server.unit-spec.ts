import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@shared/api/server', () => ({
  ServerApi: class {
    get = get
  },
}))

import { AlbumServerApi } from './AlbumApi.server'

const album = {
  artistId: 'ar1',
  cover: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id: 'al1',
  releaseDate: null,
  title: 'Album al1',
  updatedAt: '2026-11-01T00:00:00.000Z',
}

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

describe('AlbumServerApi.getById', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('returns the album the API answers with', async () => {
    get.mockResolvedValue(answer(200, album))

    await expect(AlbumServerApi.getById('al1')).resolves.toEqual(album)
    expect(get).toHaveBeenCalledWith('/api/v1/albums/{id}', {
      cache: 'force-cache',
      params: { path: { id: 'al1' } },
    })
  })

  it('returns null when the API refuses the read', async () => {
    get.mockResolvedValue(answer(404, album))

    await expect(AlbumServerApi.getById('al1')).resolves.toBeNull()
  })

  it('returns null when the body is not an album', async () => {
    get.mockResolvedValue(answer(200, { id: 'al1' }))

    await expect(AlbumServerApi.getById('al1')).resolves.toBeNull()
  })
})
