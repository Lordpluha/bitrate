import { QueryClient } from '@tanstack/react-query'

import type { CollectionRef } from '@/lib/catalog/collection-tracks-query'
import type { FeedCard } from '@/lib/catalog/feed-card'
import type { PlayableTrack } from '@/lib/catalog/playable-track'

import { usePlayCard } from './use-play-card'

const mockPlayQueue = jest.fn()
const mockFetchTracks = jest.fn<Promise<PlayableTrack[]>, [CollectionRef]>()
let mockQueryClient: QueryClient

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query'),
  useQueryClient: () => mockQueryClient,
}))
jest.mock('@/lib/player/player-store', () => ({
  usePlayerStore: (select: (state: { playQueue: jest.Mock }) => unknown) => select({ playQueue: mockPlayQueue }),
}))
jest.mock('@/lib/catalog/collection-tracks-query', () => ({
  collectionTracksQuery: (ref: { kind: 'album' | 'playlist'; id: string }) => ({
    queryKey: ['collection', ref.kind, ref.id],
    queryFn: () => mockFetchTracks(ref),
  }),
}))

const track = (id: string): PlayableTrack => ({
  id,
  title: `Track ${id}`,
  artistName: 'nova',
  artistId: 'a1',
  coverUrl: null,
  durationSec: 180,
})

type TrackCard = Extract<FeedCard, { kind: 'track' }>

const trackCard: TrackCard = { kind: 'track', id: 't1', title: 'Song', subtitle: null, imageUrl: null, track: track('t1') }
const albumCard: FeedCard = { kind: 'album', id: 'al1', title: 'Album', subtitle: 'nova', imageUrl: null }

describe('usePlayCard', () => {
  beforeEach(() => {
    mockQueryClient = new QueryClient()
  })

  afterEach(() => {
    mockQueryClient.clear()
    jest.clearAllMocks()
  })

  it('plays a track card on its own', async () => {
    await expect(usePlayCard()(trackCard)).resolves.toBe(true)

    expect(mockPlayQueue).toHaveBeenCalledWith({ tracks: [trackCard.track], startIndex: 0, source: { kind: 'feed' } })
    expect(mockFetchTracks).not.toHaveBeenCalled()
  })

  it('queues an album from its first track', async () => {
    const tracks = [track('1'), track('2')]
    mockFetchTracks.mockResolvedValue(tracks)

    await expect(usePlayCard()(albumCard)).resolves.toBe(true)

    expect(mockFetchTracks).toHaveBeenCalledWith({ kind: 'album', id: 'al1' })
    expect(mockPlayQueue).toHaveBeenCalledWith({
      tracks,
      startIndex: 0,
      source: { kind: 'album', id: 'al1', title: 'Album' },
    })
  })

  it('reports nothing played when the collection fails to load', async () => {
    mockFetchTracks.mockRejectedValue(new Error('offline'))

    await expect(usePlayCard()(albumCard)).resolves.toBe(false)

    expect(mockPlayQueue).not.toHaveBeenCalled()
  })

  it('reports nothing played for an empty collection', async () => {
    mockFetchTracks.mockResolvedValue([])

    await expect(usePlayCard()(albumCard)).resolves.toBe(false)

    expect(mockPlayQueue).not.toHaveBeenCalled()
  })
})
