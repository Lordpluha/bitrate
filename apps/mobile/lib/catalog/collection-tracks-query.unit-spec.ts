import { QueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/lib/api/api-fetch'
import { api } from '@/lib/api/client'

import { collectionTracksQuery } from './collection-tracks-query'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))
jest.mock('@/lib/api/api-fetch', () => ({ apiFetch: jest.fn() }))

const ALBUM_COVER = 'https://cdn.test/album.jpg'
const TRACK_COVER = 'https://cdn.test/track.jpg'

const coverless = { id: 't1', title: 'Intro', cover: null, duration: 90, artistId: 'a1', artist: { username: 'maya' } }
const covered = { id: 't2', title: 'Outro', cover: TRACK_COVER }

function albumResponds(status: number, body: object) {
  jest.mocked(apiFetch).mockResolvedValue(new Response(JSON.stringify(body), { status }))
}

function playlistResponds(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('collectionTracksQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(apiFetch).mockReset()
    jest.mocked(api.GET).mockReset()
  })

  it('is keyed by the collection kind and id', () => {
    expect(collectionTracksQuery({ kind: 'album', id: 'al1' }).queryKey).toEqual(['catalog', 'collection', 'album', 'al1'])
    expect(collectionTracksQuery({ kind: 'playlist', id: 'p1' }).queryKey).toEqual([
      'catalog',
      'collection',
      'playlist',
      'p1',
    ])
  })

  it('loads album tracks in order, falling back to the album cover', async () => {
    albumResponds(200, { id: 'al/1', title: 'Album', cover: ALBUM_COVER, tracks: [coverless, covered] })

    const tracks = await queryClient.fetchQuery(collectionTracksQuery({ kind: 'album', id: 'al/1' }))

    expect(apiFetch).toHaveBeenCalledWith('/api/v1/albums/al%2F1')
    expect(api.GET).not.toHaveBeenCalled()
    expect(tracks).toEqual([
      { id: 't1', title: 'Intro', artistName: 'maya', artistId: 'a1', coverUrl: ALBUM_COVER, durationSec: 90 },
      { id: 't2', title: 'Outro', artistName: null, artistId: null, coverUrl: TRACK_COVER, durationSec: null },
    ])
  })

  it('loads no tracks for an album without a track list', async () => {
    albumResponds(200, { id: 'al1', title: 'Album', cover: ALBUM_COVER })
    await expect(queryClient.fetchQuery(collectionTracksQuery({ kind: 'album', id: 'al1' }))).resolves.toEqual([])
  })

  it('fails with the status of a missing album', async () => {
    albumResponds(404, { message: 'Not found' })
    await expect(queryClient.fetchQuery(collectionTracksQuery({ kind: 'album', id: 'al1' }))).rejects.toMatchObject({
      status: 404,
    })
  })

  it('loads playlist tracks by path id without an album fallback cover', async () => {
    playlistResponds(200, { id: 'p1', tracks: [coverless, covered] })

    const tracks = await queryClient.fetchQuery(collectionTracksQuery({ kind: 'playlist', id: 'p1' }))

    expect(api.GET).toHaveBeenCalledWith('/api/v1/playlists/{id}', { params: { path: { id: 'p1' } } })
    expect(apiFetch).not.toHaveBeenCalled()
    expect(tracks.map((track) => [track.id, track.coverUrl])).toEqual([
      ['t1', null],
      ['t2', TRACK_COVER],
    ])
  })

  it('loads no tracks for a playlist answer without a body', async () => {
    playlistResponds(200)
    await expect(queryClient.fetchQuery(collectionTracksQuery({ kind: 'playlist', id: 'p1' }))).resolves.toEqual([])
  })

  it('loads no tracks for a playlist without a track list', async () => {
    playlistResponds(200, { id: 'p1' })
    await expect(queryClient.fetchQuery(collectionTracksQuery({ kind: 'playlist', id: 'p1' }))).resolves.toEqual([])
  })

  it('fails with the status of a refused playlist', async () => {
    playlistResponds(403, { message: 'Forbidden' })
    await expect(queryClient.fetchQuery(collectionTracksQuery({ kind: 'playlist', id: 'p1' }))).rejects.toMatchObject({
      status: 403,
    })
  })
})
