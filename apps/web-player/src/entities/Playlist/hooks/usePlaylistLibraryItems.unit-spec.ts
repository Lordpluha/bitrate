import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type TestUser = { username: string } | null
type OwnPlaylist = {
  _count: { tracks: number }
  cover: string | null
  createdAt: string
  id: string
  title: string
}
type LikedPlaylist = {
  cover: string | null
  createdAt: string
  id: string
  likedAt?: string
  title: string
  user?: { username: string } | null
}

const state = vi.hoisted(() => ({
  areLikedLoading: false,
  isError: false,
  isLoading: false,
  liked: undefined as LikedPlaylist[] | undefined,
  own: undefined as OwnPlaylist[] | undefined,
  refetch: () => undefined,
  user: null as TestUser,
}))

vi.mock('@/shared/hooks', () => ({ useAuth: () => ({ user: state.user }) }))
vi.mock('@/shared/utils/mediaUrl', () => ({
  getPlaylistCoverUrl: (value: string | null | undefined) => `url:${value}`,
}))
vi.mock('@/entities/Playlist/api/client', () => ({
  useLikedPlaylists: () => ({
    data: state.liked,
    isLoading: state.areLikedLoading,
  }),
  useMyPlaylists: () => ({
    data: state.own,
    isError: state.isError,
    isLoading: state.isLoading,
    refetch: state.refetch,
  }),
}))

import {
  LIKED_SONGS_ID,
  usePlaylistLibraryItems,
} from './usePlaylistLibraryItems'

const own = (id: string, cover: string | null = `${id}.jpg`): OwnPlaylist => ({
  _count: { tracks: 7 },
  cover,
  createdAt: `created-${id}`,
  id,
  title: `Title ${id}`,
})

const liked = (
  id: string,
  extra: Partial<LikedPlaylist> = {},
): LikedPlaylist => ({
  cover: `${id}.jpg`,
  createdAt: `created-${id}`,
  id,
  title: `Title ${id}`,
  ...extra,
})

afterEach(() => {
  state.areLikedLoading = false
  state.isLoading = false
  state.liked = undefined
  state.own = undefined
  state.user = null
})

describe('usePlaylistLibraryItems', () => {
  it('lists only Liked Songs while no playlists have loaded, even signed out', () => {
    const { result } = renderHook(() => usePlaylistLibraryItems())

    expect(result.current.items.map((item) => item.id)).toEqual([
      LIKED_SONGS_ID,
    ])
  })

  it('maps own playlists after Liked Songs with the owner name and track count', () => {
    state.user = { username: 'alice' }
    state.own = [own('p1'), own('p2', null)]

    const { result } = renderHook(() => usePlaylistLibraryItems())

    expect(result.current.items).toEqual([
      expect.objectContaining({ id: LIKED_SONGS_ID }),
      {
        cover: 'url:p1.jpg',
        createdAt: 'created-p1',
        id: 'p1',
        title: 'Title p1',
        tracksCount: 7,
        type: 'playlist',
        username: 'alice',
      },
      expect.objectContaining({
        cover: 'url:/images/default-playlist.jpg',
        id: 'p2',
      }),
    ])
  })

  it('labels own playlists "Playlist" when signed out', () => {
    state.own = [own('p1')]

    const { result } = renderHook(() => usePlaylistLibraryItems())

    expect(result.current.items[1]?.username).toBe('Playlist')
  })

  it('appends liked playlists by their author, preferring the like date', () => {
    state.liked = [
      liked('l1', { likedAt: 'liked-l1', user: { username: 'bob' } }),
      liked('l2', { cover: null, user: null }),
    ]

    const { result } = renderHook(() => usePlaylistLibraryItems())

    expect(result.current.items.slice(1)).toEqual([
      {
        cover: 'url:l1.jpg',
        createdAt: 'liked-l1',
        id: 'l1',
        title: 'Title l1',
        tracksCount: 0,
        type: 'playlist',
        username: 'bob',
      },
      expect.objectContaining({
        cover: 'url:/images/default-playlist.jpg',
        createdAt: 'created-l2',
        id: 'l2',
        username: 'Playlist',
      }),
    ])
  })

  it('skips a liked playlist that is already one of the own playlists', () => {
    state.user = { username: 'alice' }
    state.own = [own('p1')]
    state.liked = [liked('p1', { user: { username: 'bob' } }), liked('l1')]

    const { result } = renderHook(() => usePlaylistLibraryItems())

    expect(result.current.items.map((item) => item.id)).toEqual([
      LIKED_SONGS_ID,
      'p1',
      'l1',
    ])
    expect(result.current.items[1]?.username).toBe('alice')
  })

  it('recomputes the items when the playlists change', () => {
    const { rerender, result } = renderHook(() => usePlaylistLibraryItems())
    state.own = [own('p1')]
    rerender()

    expect(result.current.items.map((item) => item.id)).toEqual([
      LIKED_SONGS_ID,
      'p1',
    ])
  })

  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
  ])('reports loading %s/%s as %s', (ownLoading, likedLoading, expected) => {
    state.isLoading = ownLoading
    state.areLikedLoading = likedLoading

    const { result } = renderHook(() => usePlaylistLibraryItems())

    expect(result.current.isLoading).toBe(expected)
  })
})
