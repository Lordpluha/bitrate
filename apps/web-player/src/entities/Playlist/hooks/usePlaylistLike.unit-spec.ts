import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type MutateOptions = { onSuccess: () => void }
type Mutation = {
  isPending: boolean
  mutate: ReturnType<typeof vi.fn>
}

const state = vi.hoisted(() => ({
  liked: undefined as { id: string }[] | undefined,
  likeMutation: { isPending: false, mutate: vi.fn() } as Mutation,
  showApiSuccessToast: vi.fn(),
  unlikeMutation: { isPending: false, mutate: vi.fn() } as Mutation,
}))

vi.mock('@/shared/hooks', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))
vi.mock('@/shared/api/feedback', () => ({
  showApiSuccessToast: state.showApiSuccessToast,
}))
vi.mock('@/entities/Playlist/api/client', () => ({
  useLikePlaylist: () => state.likeMutation,
  useLikedPlaylists: () => ({ data: state.liked }),
  useUnlikePlaylist: () => state.unlikeMutation,
}))

import { usePlaylistLike } from './usePlaylistLike'

const variables = { params: { path: { id: 'p1' } } }

const renderLike = () =>
  renderHook(() => usePlaylistLike({ playlist: { id: 'p1' } }))

const runOnSuccess = (mutation: Mutation) => {
  const options = mutation.mutate.mock.calls[0]?.[1] as MutateOptions
  options.onSuccess()
}

afterEach(() => {
  state.liked = undefined
  state.likeMutation = { isPending: false, mutate: vi.fn() }
  state.unlikeMutation = { isPending: false, mutate: vi.fn() }
  state.showApiSuccessToast.mockReset()
})

describe('usePlaylistLike', () => {
  it('is not liked while the liked list has not loaded', () => {
    const { result } = renderLike()

    expect(result.current.isLiked).toBe(false)
    expect(result.current.isPending).toBe(false)
  })

  it('is not liked when only other playlists are liked', () => {
    state.liked = [{ id: 'p2' }]

    expect(renderLike().result.current.isLiked).toBe(false)
  })

  it('is liked when the playlist is among several liked ones', () => {
    state.liked = [{ id: 'p2' }, { id: 'p1' }]

    expect(renderLike().result.current.isLiked).toBe(true)
  })

  it('likes an unliked playlist and confirms it with a toast', () => {
    state.liked = [{ id: 'p2' }]
    const { result } = renderLike()

    act(() => result.current.toggleLike())

    expect(state.unlikeMutation.mutate).not.toHaveBeenCalled()
    expect(state.likeMutation.mutate).toHaveBeenCalledWith(
      variables,
      expect.anything(),
    )
    expect(state.showApiSuccessToast).not.toHaveBeenCalled()
    runOnSuccess(state.likeMutation)
    expect(state.showApiSuccessToast).toHaveBeenCalledWith(
      'Added to Your Library',
    )
  })

  it('unlikes a liked playlist and confirms it with a toast', () => {
    state.liked = [{ id: 'p1' }]
    const { result } = renderLike()

    act(() => result.current.toggleLike())

    expect(state.likeMutation.mutate).not.toHaveBeenCalled()
    expect(state.unlikeMutation.mutate).toHaveBeenCalledWith(
      variables,
      expect.anything(),
    )
    runOnSuccess(state.unlikeMutation)
    expect(state.showApiSuccessToast).toHaveBeenCalledWith(
      'Removed from Your Library',
    )
  })

  it.each([
    ['like', true, false],
    ['unlike', false, true],
  ])('ignores toggles while a %s request is pending', (_, like, unlike) => {
    state.likeMutation.isPending = like
    state.unlikeMutation.isPending = unlike
    const { result } = renderLike()

    expect(result.current.isPending).toBe(true)
    act(() => result.current.toggleLike())

    expect(state.likeMutation.mutate).not.toHaveBeenCalled()
    expect(state.unlikeMutation.mutate).not.toHaveBeenCalled()
  })
})
