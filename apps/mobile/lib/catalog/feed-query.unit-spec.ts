import { QueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

import { feedQuery } from './feed-query'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const COVER = 'https://cdn.test/cover.jpg'

const song = { id: 't1', title: 'Night Drive', cover: COVER, artistId: 'a1', duration: 200 }
const album = { id: 'al1', title: 'Neon', cover: null, artist: { id: 'a1', username: 'nova', avatar: null } }

function feedResponds(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('feedQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(api.GET).mockReset()
  })

  it('is keyed as the catalog feed', () => {
    expect(feedQuery.queryKey).toEqual(['catalog', 'feed'])
  })

  it('maps each non-empty section to a row of cards picked by the section', async () => {
    feedResponds(200, {
      sections: [
        { id: 'made-for-you', title: 'Made for you', items: [song] },
        { id: 'new-releases', title: 'New releases', items: [album] },
      ],
    })

    const rows = await queryClient.fetchQuery(feedQuery)

    expect(api.GET).toHaveBeenCalledWith('/api/v1/recommendations/feed')
    expect(rows).toEqual([
      {
        id: 'made-for-you',
        title: 'Made for you',
        cards: [
          {
            kind: 'track',
            id: 't1',
            title: 'Night Drive',
            subtitle: null,
            imageUrl: COVER,
            track: { id: 't1', title: 'Night Drive', artistName: null, artistId: 'a1', coverUrl: COVER, durationSec: 200 },
          },
        ],
      },
      {
        id: 'new-releases',
        title: 'New releases',
        cards: [{ kind: 'album', id: 'al1', title: 'Neon', subtitle: 'nova', imageUrl: null }],
      },
    ])
  })

  it('drops sections without items', async () => {
    feedResponds(200, {
      sections: [
        { id: 'empty', title: 'Nothing', items: [] },
        { id: 'made-for-you', title: 'Made for you', items: [song] },
      ],
    })

    const rows = await queryClient.fetchQuery(feedQuery)

    expect(rows.map((row) => row.id)).toEqual(['made-for-you'])
  })

  it('fails with the status of a refused request', async () => {
    feedResponds(503, { sections: [] })
    await expect(queryClient.fetchQuery(feedQuery)).rejects.toMatchObject({ status: 503 })
  })
})
