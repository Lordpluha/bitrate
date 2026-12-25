import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type FollowedArtist = { id: string }
type FollowedArtistsResult = {
  data: FollowedArtist[] | undefined
  isPending: boolean
}

const useFollowedArtists = vi.hoisted(() =>
  vi.fn<(enabled?: boolean) => FollowedArtistsResult>(),
)

vi.mock('@entities/Artist/api/client', () => ({ useFollowedArtists }))

import {
  type UseIsFollowingArtistInput,
  useIsFollowingArtist,
} from './useIsFollowingArtist'

const followed = (...ids: string[]) => ids.map((id) => ({ id }))

const answer = (data: FollowedArtist[] | undefined, isPending = false) =>
  useFollowedArtists.mockReturnValue({ data, isPending })

const render = (input: UseIsFollowingArtistInput) =>
  renderHook(() => useIsFollowingArtist(input)).result.current

describe('useIsFollowingArtist', () => {
  afterEach(() => {
    useFollowedArtists.mockReset()
  })

  it('reads the following list for an artist by default', () => {
    answer(followed('a1'))

    render({ artistId: 'a1' })

    expect(useFollowedArtists).toHaveBeenCalledWith(true)
  })

  it('does not read the following list when disabled', () => {
    answer(undefined)

    render({ artistId: 'a1', enabled: false })

    expect(useFollowedArtists).toHaveBeenCalledWith(false)
  })

  it('does not read the following list without an artist', () => {
    answer(undefined)

    render({})

    expect(useFollowedArtists).toHaveBeenCalledWith(false)
  })

  it('follows an artist that is in the list among others', () => {
    answer(followed('a0', 'a1', 'a2'))

    expect(render({ artistId: 'a1' })).toEqual({
      isFollowing: true,
      isPending: false,
    })
  })

  it('does not follow an artist missing from the list', () => {
    answer(followed('a0', 'a2'))

    expect(render({ artistId: 'a1' }).isFollowing).toBe(false)
  })

  it('does not follow anyone while the list is not loaded', () => {
    answer(undefined, true)

    expect(render({})).toEqual({ isFollowing: false, isPending: true })
  })

  it('updates when the list changes', () => {
    answer(followed('a0'))
    const { result, rerender } = renderHook(() =>
      useIsFollowingArtist({ artistId: 'a1' }),
    )
    expect(result.current.isFollowing).toBe(false)

    answer(followed('a0', 'a1'))
    rerender()

    expect(result.current.isFollowing).toBe(true)
  })

  it('updates when the artist changes', () => {
    answer(followed('a2'))
    const { result, rerender } = renderHook(
      ({ artistId }: { artistId: string }) =>
        useIsFollowingArtist({ artistId }),
      { initialProps: { artistId: 'a1' } },
    )
    expect(result.current.isFollowing).toBe(false)

    rerender({ artistId: 'a2' })

    expect(result.current.isFollowing).toBe(true)
  })
})
