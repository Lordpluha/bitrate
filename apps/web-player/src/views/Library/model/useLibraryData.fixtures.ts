import { vi } from 'vitest'
import type { TrackEntity } from '@/entities/Track'
import type {
  LibraryAlbum,
  LibraryPlaylist,
} from '@/views/Library/model/library.types'

/** Same value as the real `LIKED_SONGS_ID`; the mocked barrel re-exports it. */
export const LIKED_ID = 'liked-songs'

/** The part of a TanStack query result the hook reads. */
export type FakeQuery<T> = {
  data?: T
  isError: boolean
  isPending: boolean
  refetch: () => Promise<void>
}

/** The part of `usePlaylistLibraryItems` the hook reads. */
export type FakePlaylistItems = {
  items: LibraryPlaylist[]
  isError: boolean
  isLoading: boolean
  refetch: () => Promise<void>
}

const settledQuery = <T>(data?: T): FakeQuery<T> => ({
  data,
  isError: false,
  isPending: false,
  refetch: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
})

/** Mutable query results; tests replace fields before rendering. */
export const fakeQueries = {
  albums: settledQuery<LibraryAlbum[]>(),
  liked: settledQuery<TrackEntity[]>(),
  playlists: {
    items: [],
    isError: false,
    isLoading: false,
    refetch: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  } as FakePlaylistItems,
}

/** Restores every query to "settled, no data". */
export const resetFakeQueries = () => {
  fakeQueries.albums = settledQuery<LibraryAlbum[]>()
  fakeQueries.liked = settledQuery<TrackEntity[]>()
  fakeQueries.playlists = {
    items: [],
    isError: false,
    isLoading: false,
    refetch: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  }
}

/** Stand-ins for the entity barrels the hook imports. */
export const albumModuleMock = { useLikedAlbums: () => fakeQueries.albums }
export const playlistModuleMock = {
  LIKED_SONGS_ID: LIKED_ID,
  usePlaylistLibraryItems: () => fakeQueries.playlists,
}
export const trackModuleMock = { useLikedTracks: () => fakeQueries.liked }

export const createPlaylist = (
  id: string,
  title: string,
  createdAt?: string,
): LibraryPlaylist => ({
  cover: `/${id}.jpg`,
  createdAt,
  id,
  title,
  tracksCount: 7,
  type: 'playlist',
  username: 'nova',
})

export const createAlbum = (
  id: string,
  title: string,
  dates: { createdAt?: string | null; releaseDate?: string | null } = {},
): LibraryAlbum => ({ id, title, ...dates })

/** A ready track; tests vary only the id, title and creation date. */
export const createTrack = (
  id: string,
  title: string,
  createdAt = '2026-01-01T00:00:00.000Z',
): TrackEntity => ({
  id,
  title,
  duration: 100,
  artistId: 'artist-1',
  cover: null,
  createdAt,
  updatedAt: createdAt,
  releaseDate: null,
  lyrics: null,
  processingStatus: 'READY',
  publishedAt: createdAt,
  processingError: null,
  processingAttempts: 0,
  processingStartedAt: null,
  processingFinishedAt: null,
  explicit: false,
  popularity: 0,
  playCount: 0,
  isrc: null,
  previewUrl: null,
  trackNumber: null,
  discNumber: 1,
  language: null,
  deletedAt: null,
  fragmentTimescale: null,
  durationTicks: null,
})

export const ids = (items: { id: string }[]) => items.map((item) => item.id)
