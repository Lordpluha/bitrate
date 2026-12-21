import { QueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

import { historyQuery } from './history-query'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const COVER = 'https://cdn.test/cover.jpg'

function entry(trackId: string, title: string) {
  return { trackId, track: { id: trackId, title, cover: COVER, duration: 120, artistId: 'a1', artist: { username: 'nova' } } }
}

function historyResponds(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('historyQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(api.GET).mockReset()
  })

  it('is keyed as the catalog history', () => {
    expect(historyQuery.queryKey).toEqual(['catalog', 'history'])
  })

  it('requests the first page of thirty entries', async () => {
    historyResponds(200, { data: [] })

    await queryClient.fetchQuery(historyQuery)

    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', { params: { query: { page: 1, limit: 30 } } })
  })

  it('lists each played track once, keeping its newest play first', async () => {
    historyResponds(200, { data: [entry('t1', 'One'), entry('t2', 'Two'), entry('t1', 'One'), entry('t3', 'Three')] })

    const tracks = await queryClient.fetchQuery(historyQuery)

    expect(tracks).toEqual([
      { id: 't1', title: 'One', artistName: 'nova', artistId: 'a1', coverUrl: COVER, durationSec: 120 },
      { id: 't2', title: 'Two', artistName: 'nova', artistId: 'a1', coverUrl: COVER, durationSec: 120 },
      { id: 't3', title: 'Three', artistName: 'nova', artistId: 'a1', coverUrl: COVER, durationSec: 120 },
    ])
  })

  it('lists nothing for an answer without a body', async () => {
    historyResponds(200)
    await expect(queryClient.fetchQuery(historyQuery)).resolves.toEqual([])
  })

  it('fails with the status of a refused request', async () => {
    historyResponds(401, { data: [] })
    await expect(queryClient.fetchQuery(historyQuery)).rejects.toMatchObject({ status: 401 })
  })
})
