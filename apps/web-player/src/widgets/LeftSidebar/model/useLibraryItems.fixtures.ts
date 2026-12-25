import { vi } from 'vitest'
import type { LibraryMusicItem } from './library.types'

type FakeArtist = { avatar: string | null; id: string; username: string }

/** Mutable query state the mocked entity hooks read on every render. */
export const fakeLibrary = {
  artists: undefined as FakeArtist[] | undefined,
  areArtistsLoading: false,
  likedTracksCount: undefined as number | undefined,
  playlistItems: [] as LibraryMusicItem[],
  playlistsLoading: false,
  user: null as { id: string } | null,
}

export const useFollowedArtistsMock = vi.fn((_enabled: boolean) => ({
  data: fakeLibrary.artists,
  isLoading: fakeLibrary.areArtistsLoading,
}))
export const useLikedTracksCountMock = vi.fn((_enabled: boolean) => ({
  data: fakeLibrary.likedTracksCount,
}))

export const artistModuleMock = { useFollowedArtists: useFollowedArtistsMock }
export const trackModuleMock = { useLikedTracksCount: useLikedTracksCountMock }
export const playlistModuleMock = {
  LIKED_SONGS_ID: 'liked-songs',
  usePlaylistLibraryItems: () => ({
    isLoading: fakeLibrary.playlistsLoading,
    items: fakeLibrary.playlistItems,
  }),
}
export const hooksModuleMock = {
  useAuth: () => ({ user: fakeLibrary.user }),
}

export const libraryItem = (
  id: string,
  overrides: Partial<LibraryMusicItem> = {},
): LibraryMusicItem => ({
  cover: '/c.jpg',
  id,
  title: id,
  tracksCount: 1,
  type: 'playlist',
  username: 'me',
  ...overrides,
})

export const resetFakeLibrary = () => {
  fakeLibrary.artists = undefined
  fakeLibrary.areArtistsLoading = false
  fakeLibrary.likedTracksCount = undefined
  fakeLibrary.playlistItems = []
  fakeLibrary.playlistsLoading = false
  fakeLibrary.user = null
  useFollowedArtistsMock.mockClear()
  useLikedTracksCountMock.mockClear()
}
