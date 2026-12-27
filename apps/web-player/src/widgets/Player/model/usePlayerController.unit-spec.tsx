import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  '@entities/Player',
  async () => (await import('./usePlayerController.fixture')).playerModule,
)
vi.mock(
  '@entities/Settings',
  async () => (await import('./usePlayerController.fixture')).settingsModule,
)
vi.mock('@entities/Artist', async () => ({
  useArtist: (await import('./usePlayerController.fixture')).mocks.useArtist,
}))
vi.mock('@entities/Track', async () => ({
  useTrackLike: (await import('./usePlayerController.fixture')).mocks
    .useTrackLike,
}))
vi.mock('@shared/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}))
vi.mock('@shared/utils/mediaUrl', () => ({
  getTrackCoverUrl: (cover: string | null) => `cover:${cover}`,
}))
vi.mock('next/navigation', async () => ({
  useRouter: (await import('./usePlayerController.fixture')).mocks.useRouter,
}))
/** Autoplay reads the query cache; the controller only has to start it. */
vi.mock('@/features/Radio', () => ({ useContinuePlayback: vi.fn() }))
vi.mock('./useFloatingPlayerWindow', async () => ({
  useFloatingPlayerWindow: (await import('./usePlayerController.fixture')).mocks
    .useFloatingPlayerWindow,
}))
vi.mock('./usePlayerElementSync', async () => ({
  usePlayerElementSync: (await import('./usePlayerController.fixture')).mocks
    .usePlayerElementSync,
}))
vi.mock('./usePlayerHotkeys', async () => ({
  usePlayerHotkeys: (await import('./usePlayerController.fixture')).mocks
    .usePlayerHotkeys,
}))
vi.mock('./usePlayerSessionPersistence', async () => ({
  usePlayerSessionPersistence: (await import('./usePlayerController.fixture'))
    .mocks.usePlayerSessionPersistence,
}))
vi.mock('./usePlaylistShuffle', async () => ({
  usePlaylistShuffle: (await import('./usePlayerController.fixture')).mocks
    .usePlaylistShuffle,
}))
vi.mock('./useRecordListenedTrack', async () => ({
  useRecordListenedTrack: (await import('./usePlayerController.fixture')).mocks
    .useRecordListenedTrack,
}))
vi.mock('./useReportPlaybackEvents', async () => ({
  useReportPlaybackEvents: (await import('./usePlayerController.fixture')).mocks
    .useReportPlaybackEvents,
}))
vi.mock('./useStreamQualityCap', async () => ({
  useStreamQualityCap: (await import('./usePlayerController.fixture')).mocks
    .useStreamQualityCap,
}))

import { ROUTES } from '@shared/routes'
import { usePlayerController } from './usePlayerController'
import {
  doubles,
  mocks,
  resetFixture,
  store,
} from './usePlayerController.fixture'

const onExpandedChange = vi.fn()

const renderController = (isExpanded = false) =>
  renderHook(() => usePlayerController({ isExpanded, onExpandedChange }))

describe('usePlayerController wiring', () => {
  beforeEach(() => {
    resetFixture()
    onExpandedChange.mockReset()
  })

  it('looks up the current track for its artist, like and floating window', () => {
    renderController()

    expect(mocks.useArtist).toHaveBeenCalledWith('artist-1')
    expect(mocks.useTrackLike).toHaveBeenCalledWith('track-1')
    expect(mocks.useFloatingPlayerWindow).toHaveBeenCalledWith('Song')
    expect(mocks.useStreamQualityCap).toHaveBeenCalled()
    expect(mocks.usePlaylistShuffle).toHaveBeenCalledWith({
      currentQueueId: 'q-1',
      currentTrack: store.currentTrack,
      isShuffled: true,
      playlist: store.playlist,
    })
  })

  it('persists the session and reports listening of the current track', () => {
    renderController()

    expect(mocks.usePlayerSessionPersistence).toHaveBeenCalledWith(store, 'Mix')
    expect(mocks.useRecordListenedTrack).toHaveBeenCalledWith({
      currentTime: 12,
      trackId: 'track-1',
    })
    expect(mocks.useReportPlaybackEvents).toHaveBeenCalledWith({
      currentPlaylistId: 'pl-1',
      currentTime: 12,
      duration: 180,
      isPlaying: true,
      playbackSequence: 3,
      trackId: 'track-1',
    })
  })

  it('binds the hotkeys to playback, the queue route and the like toggle', () => {
    renderController()

    const [hotkeys] = mocks.usePlayerHotkeys.mock.lastCall ?? []
    expect(hotkeys).toMatchObject({
      currentTime: 12,
      duration: 180,
      isEnabled: true,
      isSingleKeyEnabled: true,
      onSeek: doubles.audio.onSeek,
      onToggleLike: doubles.trackLike.toggleLike,
      onTogglePlay: doubles.audio.togglePlayPause,
      onToggleShuffle: doubles.toggleShuffle,
      volume: 0.7,
    })

    hotkeys?.onNext()
    expect(doubles.audio.changeTrack).toHaveBeenLastCalledWith('next')
    hotkeys?.onPrevious()
    expect(doubles.audio.changeTrack).toHaveBeenLastCalledWith('prev')
    hotkeys?.onOpenQueue()
    expect(doubles.router.push).toHaveBeenCalledWith(ROUTES.queue)
  })

  it('mirrors the track and modes onto the playing element', () => {
    renderController()

    const [sync] = mocks.usePlayerElementSync.mock.lastCall ?? []
    expect(sync).toMatchObject({
      artist: 'DJ',
      coverUrl: 'cover:c.png',
      isShuffled: true,
      onRepeatToggle: store.cycleRepeatMode,
      onShuffleToggle: doubles.toggleShuffle,
      repeatMode: 'all',
      title: 'Song',
    })
    sync?.onNext()
    expect(doubles.audio.changeTrack).toHaveBeenLastCalledWith('next')
    sync?.onPrevious()
    expect(doubles.audio.changeTrack).toHaveBeenLastCalledWith('prev')
  })

  it('returns the element, desktop and responsive props for the track', () => {
    const { result } = renderController(true)
    const props = result.current

    expect(props?.elementProps).toEqual({
      bindElement: doubles.audio.bindElement,
    })
    const common = {
      artist: 'DJ',
      coverUrl: 'cover:c.png',
      isLiked: true,
      onLikeToggle: doubles.trackLike.toggleLike,
      title: 'Song',
    }
    expect(props?.desktopProps).toMatchObject({
      ...common,
      isVisible: true,
      onPictureInPicture: doubles.floating.open,
      onVolumeChange: store.setVolume,
      volume: 0.7,
    })
    expect(props?.responsiveProps).toMatchObject({
      ...common,
      floatingWindow: null,
      isExpanded: true,
      onVolumeChange: store.setVolume,
      playlistTitle: 'Mix',
      volume: 0.7,
    })
  })
})
