import type { TrackEntity } from '@entities/Track'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlaybackTrack } from '@/views/Artist/model/useArtistPlayback.fixtures'

/** Callbacks the hook hands to a mutation; tests fire them to simulate the server. */
type MutationCallbacks = { onSettled?: () => void; onSuccess?: () => void }
type RemoveInit = { params: { path: { id: string; trackId: string } } }
type AddInit = {
  body: { trackIds: string[] }
  params: { path: { id: string } }
}

const mocks = vi.hoisted(() => ({
  add: vi.fn<(init: AddInit, callbacks: MutationCallbacks) => void>(),
  confirm: vi.fn<(message?: string) => boolean>(),
  delete: vi.fn<(id: string, callbacks: MutationCallbacks) => void>(),
  push: vi.fn<(href: string) => void>(),
  remove: vi.fn<(init: RemoveInit, callbacks: MutationCallbacks) => void>(),
  success: vi.fn<(message: string) => void>(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('@/entities/Playlist', () => ({
  useAddTracksToPlaylist: () => ({ mutate: mocks.add }),
  useDeletePlaylist: () => ({ mutate: mocks.delete }),
  useRemoveTrackFromPlaylist: () => ({ mutate: mocks.remove }),
}))
vi.mock('@/shared/api/feedback', () => ({ showApiSuccessToast: mocks.success }))
vi.mock('@/shared/i18n', () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { ROUTES } from '@/shared/routes'
import { usePlaylistActions } from './usePlaylistActions'

const render = (tracks: TrackEntity[] = [createPlaybackTrack('t1')]) =>
  renderHook(
    (props: { tracks: TrackEntity[] }) =>
      usePlaylistActions({
        playlistId: 'pl-1',
        playlistTitle: 'Night Drive',
        tracks: props.tracks,
      }),
    { initialProps: { tracks } },
  )

const lastCallbacks = (
  spy: typeof mocks.add | typeof mocks.delete | typeof mocks.remove,
): MutationCallbacks => spy.mock.lastCall?.[1] ?? {}

describe('usePlaylistActions', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockImplementation(mocks.confirm)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    for (const mock of Object.values(mocks)) mock.mockReset()
  })

  it('exposes the ids of the tracks already in the playlist', () => {
    const { result, rerender } = render([
      createPlaybackTrack('t1'),
      createPlaybackTrack('t2'),
    ])

    expect([...result.current.existingTrackIds]).toEqual(['t1', 't2'])
    expect(result.current.addingTrackId).toBeNull()

    rerender({ tracks: [createPlaybackTrack('t3')] })
    expect([...result.current.existingTrackIds]).toEqual(['t3'])
  })

  describe('deletePlaylist', () => {
    it('does nothing when the user cancels the confirmation', () => {
      mocks.confirm.mockReturnValue(false)
      const { result } = render()

      result.current.deletePlaylist()

      expect(mocks.confirm).toHaveBeenCalledWith('playlist.deleteConfirm')
      expect(mocks.delete).not.toHaveBeenCalled()
    })

    it('deletes after confirmation, then toasts and goes home', () => {
      mocks.confirm.mockReturnValue(true)
      const { result } = render()

      result.current.deletePlaylist()
      expect(mocks.delete).toHaveBeenCalledWith('pl-1', expect.any(Object))
      expect(mocks.push).not.toHaveBeenCalled()

      lastCallbacks(mocks.delete).onSuccess?.()
      expect(mocks.success).toHaveBeenCalledWith('playlist.deleted')
      expect(mocks.push).toHaveBeenCalledWith(ROUTES.main)
    })
  })

  it('removes a track from this playlist and toasts on success', () => {
    const { result } = render()

    result.current.removeTrack('t1')

    expect(mocks.remove).toHaveBeenCalledWith(
      { params: { path: { id: 'pl-1', trackId: 't1' } } },
      expect.any(Object),
    )
    expect(mocks.success).not.toHaveBeenCalled()
    lastCallbacks(mocks.remove).onSuccess?.()
    expect(mocks.success).toHaveBeenCalledWith('playlist.trackRemoved')
  })

  describe('addTrack', () => {
    it('ignores a track the playlist already has', () => {
      const { result } = render([createPlaybackTrack('t1')])

      act(() => result.current.addTrack({ id: 't1' }))

      expect(mocks.add).not.toHaveBeenCalled()
      expect(result.current.addingTrackId).toBeNull()
    })

    it('adds a new track and marks it as adding until settled', () => {
      const { result } = render([createPlaybackTrack('t1')])

      act(() => result.current.addTrack({ id: 't9' }))

      expect(mocks.add).toHaveBeenCalledWith(
        { body: { trackIds: ['t9'] }, params: { path: { id: 'pl-1' } } },
        expect.any(Object),
      )
      expect(result.current.addingTrackId).toBe('t9')

      act(() => lastCallbacks(mocks.add).onSuccess?.())
      expect(mocks.success).toHaveBeenCalledWith(
        'playlist.addedTo {"title":"Night Drive"}',
      )
      expect(result.current.addingTrackId).toBe('t9')

      act(() => lastCallbacks(mocks.add).onSettled?.())
      expect(result.current.addingTrackId).toBeNull()
    })
  })
})
