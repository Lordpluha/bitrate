import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { feedQuery } from './feedQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const track = { id: 't1', title: 'Neon', artistId: 'ar1' }
const album = { id: 'al1', title: 'Nights', artistId: 'ar1', type: 'EP' }
const playlist = { id: 'p1', title: 'Synthwave', userId: 'u1' }

const madeForYou = { id: 'made-for-you', title: 'Made for you', items: [track] }
const onRepeat = { id: 'on-repeat', title: 'On repeat', items: [track] }
const newReleases = { id: 'new-releases', title: 'New releases', items: [album] }
const popularPlaylists = { id: 'popular-playlists', title: 'Popular', items: [playlist] }

const stubFeed = (body: unknown) =>
  api.GET.mockResolvedValue({ data: body, response: new Response(null) })

const fetchFeed = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(feedQuery)

describe('feedQuery', () => {
  it('asks the recommendations feed', async () => {
    stubFeed({ sections: [] })
    await fetchFeed()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/recommendations/feed')
  })

  it('keeps every shelf Home knows how to draw, in order, with its items', async () => {
    const sections = [madeForYou, onRepeat, newReleases, popularPlaylists]
    stubFeed({ sections })
    await expect(fetchFeed()).resolves.toEqual(sections)
  })

  it('skips a shelf the desktop does not know', async () => {
    stubFeed({ sections: [{ id: 'podcasts', title: 'Podcasts', items: [track] }, onRepeat] })
    await expect(fetchFeed()).resolves.toEqual([onRepeat])
  })

  it('skips a known shelf whose items do not match its kind', async () => {
    const broken = { id: 'new-releases', title: 'New releases', items: [{ id: 'x' }] }
    stubFeed({ sections: [broken, madeForYou] })
    await expect(fetchFeed()).resolves.toEqual([madeForYou])
  })

  it('skips an empty shelf', async () => {
    stubFeed({ sections: [{ ...madeForYou, items: [] }, popularPlaylists] })
    await expect(fetchFeed()).resolves.toEqual([popularPlaylists])
  })

  it('resolves to no shelves when every section is skipped', async () => {
    stubFeed({ sections: [{ id: 'podcasts' }, { ...onRepeat, items: [] }] })
    await expect(fetchFeed()).resolves.toEqual([])
  })

  it('rejects an answer without a sections list', async () => {
    stubFeed({ shelves: [madeForYou] })
    await expect(fetchFeed()).rejects.toThrow()
  })

  it('keys the cache under the discovery feed', () => {
    expect(feedQuery.queryKey).toEqual(['discovery', 'feed'])
  })
})
