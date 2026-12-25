import { QueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

import { likedTracksQuery } from './liked-tracks-query'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const COVER = 'https://cdn.test/cover.jpg'

const liked = { id: 't1', title: 'Night Drive', cover: COVER, duration: 200, artistId: 'a1', artist: { username: 'nova' } }

function likedResponds(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('likedTracksQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(api.GET).mockReset()
  })

  it('is keyed as the liked tracks', () => {
    expect(likedTracksQuery.queryKey).toEqual(['catalog', 'liked-tracks'])
  })

  it('requests the first hundred liked tracks and maps them to playable tracks', async () => {
    likedResponds(200, { data: [liked] })

    const tracks = await queryClient.fetchQuery(likedTracksQuery)

    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks/liked', { params: { query: { page: 1, limit: 100 } } })
    expect(tracks).toEqual([
      { id: 't1', title: 'Night Drive', artistName: 'nova', artistId: 'a1', coverUrl: COVER, durationSec: 200 },
    ])
  })

  it('fails with the status of a refused request', async () => {
    likedResponds(401, [])
    await expect(queryClient.fetchQuery(likedTracksQuery)).rejects.toMatchObject({ status: 401 })
  })
})
