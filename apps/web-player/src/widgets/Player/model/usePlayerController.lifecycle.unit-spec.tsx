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

import { usePlayerController } from './usePlayerController'
import {
  createAudio,
  createTrack,
  doubles,
  mocks,
  resetFixture,
  store,
} from './usePlayerController.fixture'

const onExpandedChange = vi.fn()

const renderController = () =>
  renderHook(() => usePlayerController({ isExpanded: false, onExpandedChange }))

const lastSync = () => mocks.usePlayerElementSync.mock.lastCall?.[0]
const lastHotkeys = () => mocks.usePlayerHotkeys.mock.lastCall?.[0]

describe('usePlayerController lifecycle', () => {
  beforeEach(() => {
    resetFixture()
    onExpandedChange.mockReset()
  })

  it('renders nothing and collapses the view when no track is loaded', () => {
    store.currentTrack = null
    const { result } = renderController()

    expect(result.current).toBeNull()
    expect(onExpandedChange).toHaveBeenCalledWith(false)
    expect(onExpandedChange).not.toHaveBeenCalledWith(true)
    expect(mocks.useArtist).toHaveBeenCalledWith(undefined)
    expect(mocks.useTrackLike).toHaveBeenCalledWith(undefined)
    expect(mocks.useFloatingPlayerWindow).toHaveBeenCalledWith(undefined)
    expect(mocks.useRecordListenedTrack).toHaveBeenCalledWith({
      currentTime: 12,
      trackId: undefined,
    })
    expect(mocks.useReportPlaybackEvents).toHaveBeenCalledWith(
      expect.objectContaining({ trackId: undefined }),
    )
    expect(lastHotkeys()).toMatchObject({ isEnabled: false })
    expect(lastSync()).toMatchObject({
      artist: 'DJ',
      coverUrl: '',
      title: 'common.unknown',
    })
  })

  it('collapses the view once the track is cleared', () => {
    const { rerender } = renderController()
    expect(onExpandedChange).not.toHaveBeenCalled()

    store.currentTrack = null
    rerender()

    expect(onExpandedChange).toHaveBeenCalledWith(false)
  })

  it('falls back to placeholder copy for a missing artist, title and playlist', () => {
    doubles.artist = undefined
    store.currentTrack = { ...createTrack(), title: '' }
    store.currentPlaylistName = null
    const { result } = renderController()

    expect(lastSync()).toMatchObject({
      artist: 'common.unknownArtist',
      title: 'common.unknown',
    })
    expect(result.current?.desktopProps).toMatchObject({
      artist: 'common.unknownArtist',
      title: 'common.unknown',
    })
    expect(result.current?.responsiveProps.playlistTitle).toBe(
      'common.playlist',
    )
  })

  it('routes the queue through the current router', () => {
    const { rerender } = renderController()
    const router = { push: vi.fn() }
    mocks.useRouter.mockImplementation(() => router)
    rerender()

    lastHotkeys()?.onOpenQueue()

    expect(router.push).toHaveBeenCalledOnce()
    expect(doubles.router.push).not.toHaveBeenCalled()
  })

  it('skips tracks through the current player', () => {
    const { rerender } = renderController()
    const audio = createAudio()
    mocks.useStreamingPlayer.mockImplementation(() => audio)
    rerender()

    lastHotkeys()?.onNext()
    lastHotkeys()?.onPrevious()

    expect(audio.changeTrack).toHaveBeenNthCalledWith(1, 'next')
    expect(audio.changeTrack).toHaveBeenNthCalledWith(2, 'prev')
    expect(doubles.audio.changeTrack).not.toHaveBeenCalled()
  })

  it('opens and closes the expanded view through its callbacks', () => {
    const { result } = renderController()
    expect(onExpandedChange).not.toHaveBeenCalled()

    result.current?.desktopProps.onExpand()
    expect(onExpandedChange).toHaveBeenLastCalledWith(true)
    result.current?.responsiveProps.onCloseExpanded()
    expect(onExpandedChange).toHaveBeenLastCalledWith(false)

    result.current?.desktopProps.onNext()
    expect(doubles.audio.changeTrack).toHaveBeenLastCalledWith('next')
    result.current?.responsiveProps.onPrevious()
    expect(doubles.audio.changeTrack).toHaveBeenLastCalledWith('prev')
  })
})
