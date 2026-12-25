import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getArtistAvatarUrl } from '@/shared/utils/mediaUrl'
import type { LibraryItemType } from '@/widgets/LeftSidebar/model/library.types'
import {
  fakeLibrary,
  libraryItem,
  resetFakeLibrary,
  useFollowedArtistsMock,
  useLikedTracksCountMock,
} from './useLibraryItems.fixtures'

vi.mock(
  '@/entities/Artist',
  async () => (await import('./useLibraryItems.fixtures')).artistModuleMock,
)
vi.mock(
  '@/entities/Playlist',
  async () => (await import('./useLibraryItems.fixtures')).playlistModuleMock,
)
vi.mock(
  '@/entities/Track',
  async () => (await import('./useLibraryItems.fixtures')).trackModuleMock,
)
vi.mock(
  '@/shared/hooks',
  async () => (await import('./useLibraryItems.fixtures')).hooksModuleMock,
)

import { useLibraryItems } from '@/widgets/LeftSidebar/model/useLibraryItems'

const render = (selectedTypes: LibraryItemType[] = []) =>
  renderHook(() => useLibraryItems({ selectedTypes, sort: 'title' })).result
    .current

const ids = (selectedTypes: LibraryItemType[] = []) =>
  render(selectedTypes).items.map(({ id }) => id)

describe('useLibraryItems', () => {
  beforeEach(() => {
    resetFakeLibrary()
  })

  it('loads followed artists and the liked count only for a signed-in user', () => {
    render()
    expect(useFollowedArtistsMock).toHaveBeenLastCalledWith(false)
    expect(useLikedTracksCountMock).toHaveBeenLastCalledWith(false)

    fakeLibrary.user = { id: 'u1' }
    render()
    expect(useFollowedArtistsMock).toHaveBeenLastCalledWith(true)
    expect(useLikedTracksCountMock).toHaveBeenLastCalledWith(true)
  })

  it('lists only playlists while the followed artists are not loaded', () => {
    fakeLibrary.playlistItems = [libraryItem('p1')]

    expect(render().items).toEqual([libraryItem('p1')])
  })

  it('merges playlists with followed artists as artist rows', () => {
    fakeLibrary.playlistItems = [libraryItem('p1', { title: 'Beta' })]
    fakeLibrary.artists = [{ avatar: 'a.jpg', id: 'ar1', username: 'Alpha' }]

    expect(render().items).toEqual([
      {
        cover: getArtistAvatarUrl('a.jpg'),
        id: 'ar1',
        title: 'Alpha',
        tracksCount: 0,
        type: 'artist',
        username: 'Artist',
      },
      libraryItem('p1', { title: 'Beta' }),
    ])
  })

  it('shows the liked-tracks count on Liked Songs only', () => {
    fakeLibrary.likedTracksCount = 42
    fakeLibrary.playlistItems = [
      libraryItem('liked-songs', { tracksCount: 0 }),
      libraryItem('p1', { tracksCount: 7 }),
    ]

    const counts = render().items.map(({ id, tracksCount }) => [
      id,
      tracksCount,
    ])
    expect(counts).toEqual([
      ['liked-songs', 42],
      ['p1', 7],
    ])
  })

  it('shows zero on Liked Songs until the count arrives', () => {
    fakeLibrary.playlistItems = [libraryItem('liked-songs', { tracksCount: 9 })]

    expect(render().items[0]?.tracksCount).toBe(0)
  })

  it('applies no filter when no type is selected, otherwise keeps only those types', () => {
    fakeLibrary.playlistItems = [libraryItem('p1')]
    fakeLibrary.artists = [{ avatar: null, id: 'ar1', username: 'Zed' }]

    expect(ids()).toEqual(['p1', 'ar1'])
    expect(ids(['artist'])).toEqual(['ar1'])
    expect(ids(['playlist'])).toEqual(['p1'])
    expect(ids(['artist', 'playlist'])).toEqual(['p1', 'ar1'])
  })

  it('recomputes the list when the selected types change', () => {
    fakeLibrary.playlistItems = [libraryItem('p1')]
    fakeLibrary.artists = [{ avatar: null, id: 'ar1', username: 'Zed' }]
    const noTypes: LibraryItemType[] = []
    const { rerender, result } = renderHook(
      ({ selectedTypes }: { selectedTypes: LibraryItemType[] }) =>
        useLibraryItems({ selectedTypes, sort: 'title' }),
      { initialProps: { selectedTypes: noTypes } },
    )

    rerender({ selectedTypes: ['artist'] })

    expect(result.current.items.map(({ id }) => id)).toEqual(['ar1'])
  })

  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
    [true, true, true],
  ])(
    'playlists loading %s, artists loading %s → loading %s',
    (playlists, artists, expected) => {
      fakeLibrary.playlistsLoading = playlists
      fakeLibrary.areArtistsLoading = artists

      expect(render().isLoading).toBe(expected)
    },
  )
})
