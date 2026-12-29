import { vi } from 'vitest'
import type { UsePlayerHotkeysInput } from './usePlayerHotkeys'

/** Shared doubles for the usePlayerController specs; every collaborator is mocked. */
export type FakeTrack = {
  artistId: string
  cover: string | null
  id: string
  title: string
}

type FakeArtist = { username: string } | undefined
type FakeAudio = {
  bindElement: () => void
  changeTrack: (direction: 'next' | 'prev') => void
  onSeek: (time: number) => void
  togglePlayPause: () => void
}
type FakeSyncInput = {
  artist: string
  coverUrl: string
  onNext: () => void
  onPrevious: () => void
  title: string
}
type FakeRouter = { push: (href: string) => void }

export const createTrack = (): FakeTrack => ({
  artistId: 'artist-1',
  cover: 'c.png',
  id: 'track-1',
  title: 'Song',
})

const createStore = () => ({
  currentPlaylistId: 'pl-1',
  currentPlaylistName: 'Mix' as string | null,
  currentQueueId: 'q-1',
  currentTime: 12,
  currentTrack: createTrack() as FakeTrack | null,
  cycleRepeatMode: vi.fn<(...args: unknown[]) => void>(),
  duration: 180,
  isPlaying: true,
  isShuffled: true,
  playbackSequence: 3,
  playlist: [createTrack()],
  repeatMode: 'all',
  setVolume: vi.fn<(...args: unknown[]) => void>(),
  singleKeyShortcuts: true,
  volume: 0.7,
})

export type FakeStore = ReturnType<typeof createStore>

export const store: FakeStore = createStore()

export const createAudio = (): FakeAudio => ({
  bindElement: vi.fn(),
  changeTrack: vi.fn(),
  onSeek: vi.fn(),
  togglePlayPause: vi.fn(),
})

export const doubles = {
  artist: { username: 'DJ' } as FakeArtist,
  audio: createAudio(),
  floating: { open: vi.fn<(...args: unknown[]) => void>(), targetWindow: null },
  router: { push: vi.fn() } as FakeRouter,
  toggleShuffle: vi.fn<(...args: unknown[]) => void>(),
  trackLike: {
    isLiked: true,
    toggleLike: vi.fn<(...args: unknown[]) => void>(),
  },
}

export const mocks = {
  useArtist: vi.fn<(id?: string) => { data: FakeArtist }>(),
  useFloatingPlayerWindow: vi.fn<(title?: string) => typeof doubles.floating>(),
  usePlayerElementSync: vi.fn<(input: FakeSyncInput) => void>(),
  usePlayerHotkeys: vi.fn<(input: UsePlayerHotkeysInput) => void>(),
  usePlayerSessionPersistence: vi.fn<(...args: unknown[]) => void>(),
  usePlaylistShuffle: vi.fn<(input: object) => () => void>(),
  useRecordListenedTrack: vi.fn<(...args: unknown[]) => void>(),
  useReportPlaybackEvents: vi.fn<(...args: unknown[]) => void>(),
  useRouter: vi.fn<() => FakeRouter>(),
  useStreamQualityCap: vi.fn<(...args: unknown[]) => void>(),
  useStreamingPlayer: vi.fn<() => FakeAudio>(),
  useTrackLike: vi.fn<(id?: string) => typeof doubles.trackLike>(),
}

export const resetFixture = () => {
  vi.clearAllMocks()
  Object.assign(store, createStore())
  doubles.artist = { username: 'DJ' }
  mocks.useArtist.mockImplementation(() => ({ data: doubles.artist }))
  mocks.useFloatingPlayerWindow.mockImplementation(() => doubles.floating)
  mocks.usePlaylistShuffle.mockImplementation(() => doubles.toggleShuffle)
  mocks.useRouter.mockImplementation(() => doubles.router)
  mocks.useStreamingPlayer.mockImplementation(() => doubles.audio)
  mocks.useTrackLike.mockImplementation(() => doubles.trackLike)
}

const select = <T>(selector: (state: FakeStore) => T) => selector(store)

export const playerModule = {
  selectCurrentPlaylistName: (state: FakeStore) => state.currentPlaylistName,
  selectMusicPlayer: (state: FakeStore) => state,
  selectRepeatMode: (state: FakeStore) => state.repeatMode,
  usePlayerStore: select,
  useStreamingPlayer: () => mocks.useStreamingPlayer(),
}

export const settingsModule = {
  selectSingleKeyShortcuts: (state: FakeStore) => state.singleKeyShortcuts,
  useSettingsStore: select,
}
