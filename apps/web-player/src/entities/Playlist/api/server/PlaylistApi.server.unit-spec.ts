import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@shared/api/server', () => ({
  ServerApi: class {
    get = get
  },
}))

import { PlaylistServerApi } from './PlaylistApi.server'

const playlist = {
  cover: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id: 'pl1',
  isPublic: true,
  title: 'Mix',
  tracks: [],
  updatedAt: '2026-11-01T00:00:00.000Z',
  userId: 'u1',
}

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

const freshRead = {
  cache: 'no-store',
  params: { path: { id: 'pl1' } },
}

beforeEach(() => {
  get.mockReset()
})

describe('PlaylistServerApi.getMetadataById', () => {
  it('reads the playlist fresh and returns it', async () => {
    get.mockResolvedValue(answer(200, playlist))

    await expect(PlaylistServerApi.getMetadataById('pl1')).resolves.toEqual(
      playlist,
    )
    expect(get).toHaveBeenCalledWith('/api/v1/playlists/{id}', freshRead)
  })

  it('returns null when the API refuses the read', async () => {
    get.mockResolvedValue(answer(404, playlist))

    await expect(PlaylistServerApi.getMetadataById('pl1')).resolves.toBeNull()
  })

  it('returns null when the body is not a playlist', async () => {
    get.mockResolvedValue(answer(200, { id: 'pl1' }))

    await expect(PlaylistServerApi.getMetadataById('pl1')).resolves.toBeNull()
  })
})

describe('PlaylistServerApi.getPlaylists', () => {
  it('returns the raw API answer of a fresh read', async () => {
    const raw = answer(200, playlist)
    get.mockResolvedValue(raw)

    await expect(PlaylistServerApi.getPlaylists('pl1')).resolves.toBe(raw)
    expect(get).toHaveBeenCalledWith('/api/v1/playlists/{id}', freshRead)
  })
})
