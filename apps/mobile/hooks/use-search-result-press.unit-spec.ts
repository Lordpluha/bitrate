import type { FeedCard } from '@/lib/catalog/feed-card'
import type { SearchResponse } from '@/lib/catalog/fetch-search'
import type { PlayableTrack, QueueSource } from '@/lib/catalog/playable-track'
import type { SearchResult } from '@/lib/catalog/search-query'

import { useSearchResultPress } from './use-search-result-press'

type QueueInput = { tracks: PlayableTrack[]; startIndex: number; source: QueueSource }
type PlayerSlice = { playQueue: (input: QueueInput) => void }

const mockPlayCard = jest.fn<Promise<boolean>, [FeedCard]>().mockResolvedValue(true)
const mockPlayQueue = jest.fn<void, [QueueInput]>()

jest.mock('@/hooks/use-play-card', () => ({ usePlayCard: () => mockPlayCard }))
jest.mock('@/lib/player/player-store', () => ({
  usePlayerStore: (select: (player: PlayerSlice) => unknown) => select({ playQueue: mockPlayQueue }),
}))

const hit = (id: string, type: SearchResult['type']): SearchResult => ({
  id,
  title: `Title ${id}`,
  subtitle: `Subtitle ${id}`,
  image: null,
  type,
  rank: 1,
  artistId: 'a1',
  ownerId: null,
})

const responseWith = (tracks: SearchResult[]): SearchResponse => ({
  data: { tracks, artists: [], albums: [], playlists: [] },
  totals: { tracks: tracks.length, artists: 0, albums: 0, playlists: 0 },
  total: tracks.length,
  page: 1,
  limit: 20,
  limitPerType: 20,
  topResult: null,
})

const tracks = [hit('t1', 'tracks'), hit('t2', 'tracks'), hit('t3', 'tracks')]

function queuedInput(): { ids: string[]; startIndex: number; source: QueueSource } {
  expect(mockPlayQueue).toHaveBeenCalledTimes(1)
  const [input] = mockPlayQueue.mock.calls[0]
  return { ids: input.tracks.map((track) => track.id), startIndex: input.startIndex, source: input.source }
}

describe('useSearchResultPress', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('makes artist hits inert', () => {
    const pressFor = useSearchResultPress(responseWith(tracks))

    expect(pressFor(hit('ar1', 'artists'))).toBeUndefined()
  })

  it('queues every track hit, starting from the pressed one', () => {
    useSearchResultPress(responseWith(tracks))(tracks[1])?.()

    expect(queuedInput()).toEqual({ ids: ['t1', 't2', 't3'], startIndex: 1, source: { kind: 'search' } })
    expect(mockPlayCard).not.toHaveBeenCalled()
  })

  it('maps each queued hit to a playable track', () => {
    useSearchResultPress(responseWith(tracks))(tracks[0])?.()

    const [input] = mockPlayQueue.mock.calls[0]
    expect(input.tracks[2]).toEqual(
      expect.objectContaining({ id: 't3', title: 'Title t3', artistName: 'Subtitle t3' }),
    )
  })

  it('starts from the first hit when the pressed track is not among the hits', () => {
    useSearchResultPress(responseWith(tracks))(hit('other', 'tracks'))?.()

    expect(queuedInput()).toEqual({ ids: ['t1', 't2', 't3'], startIndex: 0, source: { kind: 'search' } })
  })

  it('queues only the pressed track before the search has answered', () => {
    useSearchResultPress(undefined)(tracks[2])?.()

    expect(queuedInput()).toEqual({ ids: ['t3'], startIndex: 0, source: { kind: 'search' } })
  })

  it('does not play anything until the press handler runs', () => {
    const onPress = useSearchResultPress(responseWith(tracks))(tracks[0])

    expect(onPress).toEqual(expect.any(Function))
    expect(mockPlayQueue).not.toHaveBeenCalled()
  })

  it.each([
    ['albums', 'album'],
    ['playlists', 'playlist'],
  ] as const)('plays %s through their card as a %s', (type, kind) => {
    const result = hit('c1', type)

    useSearchResultPress(responseWith(tracks))(result)?.()

    expect(mockPlayCard).toHaveBeenCalledWith({
      kind,
      id: 'c1',
      title: 'Title c1',
      subtitle: 'Subtitle c1',
      imageUrl: null,
    })
    expect(mockPlayQueue).not.toHaveBeenCalled()
  })
})
