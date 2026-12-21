import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@shared/api/server', () => ({
  ServerApi: class {
    get = get
  },
}))

import { ArtistServerApi } from './ArtistApi.server'

const artist = {
  avatar: null,
  backgroundImage: null,
  bio: null,
  id: 'ar1',
  monthlyListeners: null,
  username: 'nova',
  verified: false,
}

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

describe('ArtistServerApi.getByUsername', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('returns the artist, revalidated every five minutes', async () => {
    get.mockResolvedValue(answer(200, artist))

    await expect(ArtistServerApi.getByUsername('nova')).resolves.toEqual(artist)
    expect(get).toHaveBeenCalledWith('/api/v1/artists/username/{username}', {
      next: { revalidate: 300 },
      params: { path: { username: 'nova' } },
    })
  })

  it('returns null when the API refuses the read', async () => {
    get.mockResolvedValue(answer(404, artist))

    await expect(ArtistServerApi.getByUsername('nova')).resolves.toBeNull()
  })

  it('returns null when the body is not an artist', async () => {
    get.mockResolvedValue(answer(200, { id: 'ar1' }))

    await expect(ArtistServerApi.getByUsername('nova')).resolves.toBeNull()
  })
})

describe('ArtistServerApi.findUsernameById', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('returns the current username, uncached', async () => {
    get.mockResolvedValue(answer(200, artist))

    await expect(ArtistServerApi.findUsernameById('ar1')).resolves.toBe('nova')
    expect(get).toHaveBeenCalledWith('/api/v1/artists/{id}', {
      cache: 'no-store',
      params: { path: { id: 'ar1' } },
    })
  })

  it('returns null for an unknown artist answered with an empty body', async () => {
    get.mockResolvedValue(answer(200))

    await expect(ArtistServerApi.findUsernameById('ar1')).resolves.toBeNull()
  })

  it('returns null when the API refuses the read below 500', async () => {
    get.mockResolvedValue(answer(499, artist))

    await expect(ArtistServerApi.findUsernameById('ar1')).resolves.toBeNull()
  })

  it.each([500, 503])('throws on a server failure %i', async (status) => {
    get.mockResolvedValue(answer(status, artist))

    await expect(ArtistServerApi.findUsernameById('ar1')).rejects.toThrow(
      `status ${status}`,
    )
  })
})
