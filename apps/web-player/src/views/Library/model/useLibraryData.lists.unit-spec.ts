import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SortMode } from '@/views/Library/model/library.types'
import {
  createAlbum,
  createPlaylist,
  createTrack,
  fakeQueries,
  ids,
  LIKED_ID,
  resetFakeQueries,
} from './useLibraryData.fixtures'

vi.mock(
  '@/entities/Album',
  async () => (await import('./useLibraryData.fixtures')).albumModuleMock,
)
vi.mock(
  '@/entities/Playlist',
  async () => (await import('./useLibraryData.fixtures')).playlistModuleMock,
)
vi.mock(
  '@/entities/Track',
  async () => (await import('./useLibraryData.fixtures')).trackModuleMock,
)

import { useLibraryData } from '@/views/Library/model/useLibraryData'

type Props = { query: string; sortMode: SortMode }

const render = (props: Partial<Props> = {}) =>
  renderHook(
    ({ query, sortMode }: Props) =>
      useLibraryData({ activeSection: 'playlists', query, sortMode }),
    { initialProps: { query: '', sortMode: 'title', ...props } },
  )

const liked = createPlaylist(LIKED_ID, 'Liked Songs')
const alpha = createPlaylist('p-alpha', 'Alpha', '2026-01-01T00:00:00.000Z')
const zulu = createPlaylist('p-zulu', 'Zulu', '2026-03-01T00:00:00.000Z')

describe('useLibraryData playlists', () => {
  beforeEach(() => {
    resetFakeQueries()
  })

  it('counts Liked Songs from the liked tracks and leaves others alone', () => {
    fakeQueries.playlists.items = [alpha, liked]
    fakeQueries.liked.data = [
      createTrack('t1', 'One'),
      createTrack('t2', 'Two'),
    ]

    const { result } = render()

    expect(result.current.playlists).toEqual([
      { ...liked, tracksCount: 2 },
      alpha,
    ])
  })

  it('counts zero liked songs while the liked tracks are unknown', () => {
    fakeQueries.playlists.items = [liked]

    expect(render().result.current.playlists).toEqual([
      { ...liked, tracksCount: 0 },
    ])
  })

  it('keeps Liked Songs first whatever its position or the sort mode', () => {
    fakeQueries.playlists.items = [zulu, liked, alpha]
    expect(ids(render().result.current.playlists)).toEqual([
      LIKED_ID,
      'p-alpha',
      'p-zulu',
    ])

    fakeQueries.playlists.items = [alpha, zulu, liked]
    expect(
      ids(render({ sortMode: 'recent' }).result.current.playlists),
    ).toEqual([LIKED_ID, 'p-zulu', 'p-alpha'])
  })

  it('filters by title and follows query and sort changes', () => {
    fakeQueries.playlists.items = [liked, alpha, zulu]
    const { result, rerender } = render({ query: 'ZU' })

    expect(ids(result.current.playlists)).toEqual(['p-zulu'])

    rerender({ query: '', sortMode: 'title' })
    expect(ids(result.current.playlists)).toEqual([
      LIKED_ID,
      'p-alpha',
      'p-zulu',
    ])

    rerender({ query: '', sortMode: 'recent' })
    expect(ids(result.current.playlists)).toEqual([
      LIKED_ID,
      'p-zulu',
      'p-alpha',
    ])
  })
})

describe('useLibraryData tracks', () => {
  beforeEach(() => {
    resetFakeQueries()
  })

  it('is empty while the liked tracks are unknown', () => {
    expect(render().result.current.tracks).toEqual([])
  })

  it('filters and sorts the liked tracks, following prop changes', () => {
    fakeQueries.liked.data = [
      createTrack('t-old', 'Beta', '2026-01-01T00:00:00.000Z'),
      createTrack('t-new', 'Gamma', '2026-02-01T00:00:00.000Z'),
      createTrack('t-mid', 'Alpha', '2026-01-15T00:00:00.000Z'),
    ]
    const { result, rerender } = render()

    expect(ids(result.current.tracks)).toEqual(['t-mid', 't-old', 't-new'])

    rerender({ query: '', sortMode: 'recent' })
    expect(ids(result.current.tracks)).toEqual(['t-new', 't-mid', 't-old'])

    rerender({ query: 'gam', sortMode: 'recent' })
    expect(ids(result.current.tracks)).toEqual(['t-new'])
  })
})

describe('useLibraryData albums', () => {
  beforeEach(() => {
    resetFakeQueries()
  })

  it('is empty while the liked albums are unknown', () => {
    expect(render().result.current.albums).toEqual([])
  })

  it('sorts recent albums by release date, else by when they were added', () => {
    fakeQueries.albums.data = [
      createAlbum('a-2020', 'Alpha', {
        createdAt: '2026-06-01T00:00:00.000Z',
        releaseDate: '2020-01-01T00:00:00.000Z',
      }),
      createAlbum('a-2024', 'Beta', {
        createdAt: '2025-01-01T00:00:00.000Z',
        releaseDate: '2024-01-01T00:00:00.000Z',
      }),
      createAlbum('a-2022', 'Gamma', {
        createdAt: '2022-01-01T00:00:00.000Z',
        releaseDate: null,
      }),
    ]

    const { result, rerender } = render({ sortMode: 'recent' })

    expect(ids(result.current.albums)).toEqual(['a-2024', 'a-2022', 'a-2020'])

    rerender({ query: '', sortMode: 'title' })
    expect(ids(result.current.albums)).toEqual(['a-2020', 'a-2024', 'a-2022'])

    rerender({ query: 'bet', sortMode: 'title' })
    expect(ids(result.current.albums)).toEqual(['a-2024'])
  })
})
