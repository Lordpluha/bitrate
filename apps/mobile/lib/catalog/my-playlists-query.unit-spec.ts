import { QueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

import { myPlaylistsQuery } from './my-playlists-query'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const COVER = 'https://cdn.test/playlist.jpg'

function playlistsRespond(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('myPlaylistsQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(api.GET).mockReset()
  })

  it('is keyed as the own playlists', () => {
    expect(myPlaylistsQuery.queryKey).toEqual(['catalog', 'my-playlists'])
  })

  it('requests the first fifty playlists and summarises each', async () => {
    playlistsRespond(200, {
      data: [
        { id: 'p1', title: 'Road trip', cover: COVER },
        { id: 'p2', title: 'Focus', cover: null },
      ],
    })

    const playlists = await queryClient.fetchQuery(myPlaylistsQuery)

    expect(api.GET).toHaveBeenCalledWith('/api/v1/playlists/me', { params: { query: { page: 1, limit: 50 } } })
    expect(playlists).toEqual([
      { id: 'p1', title: 'Road trip', coverUrl: COVER },
      { id: 'p2', title: 'Focus', coverUrl: null },
    ])
  })

  it('lists nothing for an answer without a body', async () => {
    playlistsRespond(200)
    await expect(queryClient.fetchQuery(myPlaylistsQuery)).resolves.toEqual([])
  })

  it('fails with the status of a refused request', async () => {
    playlistsRespond(401, { data: [] })
    await expect(queryClient.fetchQuery(myPlaylistsQuery)).rejects.toMatchObject({ status: 401 })
  })
})
