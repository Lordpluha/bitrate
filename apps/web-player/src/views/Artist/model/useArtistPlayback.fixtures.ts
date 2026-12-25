import type { TrackEntity } from '@entities/Track'
import { vi } from 'vitest'

/** What `playPlaylist` receives from the artist page. */
export type PlayPlaylistCall = {
  currentPlaylistId: string | null
  currentPlaylistName: string | null
  startTrack: TrackEntity
  startTrackIndex?: number
  tracks: TrackEntity[]
}

/** The slice of the player store the artist playback hook reads. */
export type FakePlayerState = {
  currentPlaylistId: string | null
  isPlaying: boolean
  playPlaylist: (input: PlayPlaylistCall) => void
  setShuffleEnabled: (isShuffled: boolean) => void
  togglePlay: () => void
}

/** A mutable fake store; tests set the playback fields before rendering. */
export const fakePlayer = {
  currentPlaylistId: null as string | null,
  isPlaying: false,
  playPlaylist: vi.fn<(input: PlayPlaylistCall) => void>(),
  setShuffleEnabled: vi.fn<(isShuffled: boolean) => void>(),
  togglePlay: vi.fn<() => void>(),
}

/** Resets the fake store to "nothing playing" with fresh spies. */
export const resetFakePlayer = () => {
  fakePlayer.currentPlaylistId = null
  fakePlayer.isPlaying = false
  fakePlayer.playPlaylist.mockReset()
  fakePlayer.setShuffleEnabled.mockReset()
  fakePlayer.togglePlay.mockReset()
}

/** Stands in for `@entities/Player`, reading from `fakePlayer`. */
export const playerModuleMock = {
  selectCurrentPlaylistId: (state: FakePlayerState) => state.currentPlaylistId,
  selectIsPlaying: (state: FakePlayerState) => state.isPlaying,
  usePlayerStore: <T>(selector: (state: FakePlayerState) => T): T =>
    selector(fakePlayer),
}

/** The single `playPlaylist` call a handler made. */
export const lastPlayCall = (): PlayPlaylistCall | undefined =>
  fakePlayer.playPlaylist.mock.lastCall?.[0]

/** Track ids of the list the last `playPlaylist` call queued. */
export const playedIds = () => lastPlayCall()?.tracks.map((track) => track.id)

/** Builds a fully populated ready track; tests vary only its id. */
export const createPlaybackTrack = (id: string): TrackEntity => ({
  id,
  title: id,
  duration: 100,
  artistId: 'artist-1',
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  releaseDate: null,
  lyrics: null,
  processingStatus: 'READY',
  publishedAt: '2026-01-01T00:00:00.000Z',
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
