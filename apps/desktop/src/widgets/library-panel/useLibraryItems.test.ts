import { afterEach, describe, expect, it, vi } from 'vitest'
import { useLibraryItems } from './useLibraryItems'

type QueryStub = {
  data: readonly object[] | undefined
  isPending: boolean
  isError: boolean
  refetch: () => Promise<void>
}

/** Each library list's query result, by its query key. */
const queries = vi.hoisted(() => new Map<string, QueryStub>())

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: (options: { queryKey: readonly string[] }) => queries.get(options.queryKey.join('/')),
}))

const MINE = 'playlists/mine'
const SAVED_PLAYLISTS = 'playlists/liked'
const SAVED_ALBUMS = 'albums/liked'

const stub = (overrides: Partial<QueryStub> = {}): QueryStub => ({
  data: undefined,
  isPending: false,
  isError: false,
  refetch: vi.fn(() => Promise.resolve()),
  ...overrides,
})

const given = (mine: QueryStub, savedPlaylists: QueryStub, savedAlbums: QueryStub) => {
  queries.set(MINE, mine)
  queries.set(SAVED_PLAYLISTS, savedPlaylists)
  queries.set(SAVED_ALBUMS, savedAlbums)
}

afterEach(() => {
  queries.clear()
})

describe('useLibraryItems', () => {
  it('lists own playlists, then saved playlists, then saved albums', () => {
    given(
      stub({ data: [{ id: 'p1', title: 'Mine', cover: 'mine.webp', userId: 'me' }] }),
      stub({
        data: [
          {
            id: 'p2',
            title: 'Theirs',
            cover: null,
            userId: 'u2',
            user: { id: 'u2', username: 'ann', avatar: null },
          },
          { id: 'p3', title: 'Ownerless', cover: null, userId: 'u3' },
        ],
      }),
      stub({ data: [{ id: 'a1', title: 'Album', cover: 'a.webp', artistId: 'x' }] }),
    )

    expect(useLibraryItems().items).toEqual([
      {
        id: 'p1',
        kind: 'playlist',
        title: 'Mine',
        owner: null,
        coverUrl: '/api-media/static/playlists/covers/mine.webp',
        href: '/main/playlist/p1',
      },
      {
        id: 'p2',
        kind: 'playlist',
        title: 'Theirs',
        owner: 'ann',
        coverUrl: null,
        href: '/main/playlist/p2',
      },
      {
        id: 'p3',
        kind: 'playlist',
        title: 'Ownerless',
        owner: null,
        coverUrl: null,
        href: '/main/playlist/p3',
      },
      {
        id: 'a1',
        kind: 'album',
        title: 'Album',
        owner: null,
        coverUrl: '/api-media/static/albums/covers/a.webp',
        href: '/main/album/a1',
      },
    ])
  })

  it('has no items while no list has arrived', () => {
    given(stub({ isPending: true }), stub({ isPending: true }), stub({ isPending: true }))

    const library = useLibraryItems()

    expect(library.items).toEqual([])
    expect(library.isPending).toBe(true)
    expect(library.isError).toBe(false)
  })

  it('stops pending as soon as one list arrives', () => {
    given(stub({ data: [] }), stub({ isPending: true }), stub({ isPending: true }))

    expect(useLibraryItems().isPending).toBe(false)
  })

  it('reports an error when any one list fails', () => {
    given(stub({ data: [] }), stub({ isError: true }), stub({ data: [] }))

    expect(useLibraryItems().isError).toBe(true)
  })

  it('retries only the lists that failed', () => {
    const mine = stub({ isError: true })
    const savedPlaylists = stub({ data: [] })
    const savedAlbums = stub({ isError: true })
    given(mine, savedPlaylists, savedAlbums)

    useLibraryItems().retry()

    expect(mine.refetch).toHaveBeenCalledTimes(1)
    expect(savedPlaylists.refetch).not.toHaveBeenCalled()
    expect(savedAlbums.refetch).toHaveBeenCalledTimes(1)
  })
})
