import type { TrackEntity } from '@entities/Track'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlaybackTrack } from './useArtistPlayback.fixtures'

/** The album fields the API returns, including ones the page does not show. */
type ApiAlbum = {
  id: string
  title: string
  cover: string | null
  releaseDate: string | null
  description: string | null
}

/** The part of a TanStack query result the hook reads. */
type QueryState<T> = { data?: T; isError: boolean; isPending: boolean }

const queries = vi.hoisted(() => ({
  albums: vi.fn<(artistId: string) => QueryState<ApiAlbum[]>>(),
  tracks: vi.fn<(artistId: string) => QueryState<TrackEntity[]>>(),
  topTracks:
    vi.fn<(artistId: string, limit: number) => QueryState<TrackEntity[]>>(),
}))

vi.mock('@entities/Album', () => ({ useArtistAlbums: queries.albums }))
vi.mock('@entities/Track', () => ({
  useArtistTopTracks: queries.topTracks,
  useArtistTracks: queries.tracks,
}))

import { useArtistContent } from './useArtistContent'

const settled = <T>(data?: T): QueryState<T> => ({
  data,
  isError: false,
  isPending: false,
})

const apiAlbum = (id: string, releaseDate: string | null): ApiAlbum => ({
  id,
  title: `Title ${id}`,
  cover: `/${id}.jpg`,
  releaseDate,
  description: 'not shown on the artist page',
})

const render = () =>
  renderHook(() => useArtistContent({ artistId: 'artist-1' }))

describe('useArtistContent', () => {
  beforeEach(() => {
    queries.albums.mockReset().mockReturnValue(settled<ApiAlbum[]>())
    queries.tracks.mockReset().mockReturnValue(settled<TrackEntity[]>())
    queries.topTracks.mockReset().mockReturnValue(settled<TrackEntity[]>())
  })

  it('returns empty lists while no query has data', () => {
    const { result } = render()

    expect(result.current).toEqual({
      albums: [],
      isError: false,
      isPending: false,
      tracks: [],
      popularTracks: [],
    })
  })

  it('passes tracks and popular tracks through unchanged', () => {
    const tracks = [createPlaybackTrack('t1'), createPlaybackTrack('t2')]
    const popular = [createPlaybackTrack('t2')]
    queries.tracks.mockReturnValue(settled(tracks))
    queries.topTracks.mockReturnValue(settled(popular))

    const { result } = render()

    expect(result.current.tracks).toBe(tracks)
    expect(result.current.popularTracks).toBe(popular)
    expect(queries.tracks).toHaveBeenCalledWith('artist-1')
    expect(queries.albums).toHaveBeenCalledWith('artist-1')
    expect(queries.topTracks).toHaveBeenCalledWith('artist-1', 10)
  })

  it('keeps only the shown album fields, newest release first, undated last', () => {
    queries.albums.mockReturnValue(
      settled([
        apiAlbum('old', '2020-01-01'),
        apiAlbum('undated', null),
        apiAlbum('new', '2024-05-01'),
        apiAlbum('mid', '2022-03-01'),
      ]),
    )

    const { result } = render()

    expect(result.current.albums).toEqual([
      {
        id: 'new',
        title: 'Title new',
        cover: '/new.jpg',
        releaseDate: '2024-05-01',
      },
      {
        id: 'mid',
        title: 'Title mid',
        cover: '/mid.jpg',
        releaseDate: '2022-03-01',
      },
      {
        id: 'old',
        title: 'Title old',
        cover: '/old.jpg',
        releaseDate: '2020-01-01',
      },
      {
        id: 'undated',
        title: 'Title undated',
        cover: '/undated.jpg',
        releaseDate: null,
      },
    ])
  })

  it('sorts an undated album after a dated one whichever comes first', () => {
    queries.albums.mockReturnValue(
      settled([apiAlbum('dated', '2021-01-01'), apiAlbum('undated', null)]),
    )

    const { result } = render()

    expect(result.current.albums.map((album) => album.id)).toEqual([
      'dated',
      'undated',
    ])
  })

  it('recomputes albums when the album data changes', () => {
    const { result, rerender } = render()
    expect(result.current.albums).toEqual([])

    queries.albums.mockReturnValue(settled([apiAlbum('late', '2023-01-01')]))
    rerender()

    expect(result.current.albums.map((album) => album.id)).toEqual(['late'])
  })

  it.each([
    { tracksFlag: true, albumsFlag: false, expected: true },
    { tracksFlag: false, albumsFlag: true, expected: true },
    { tracksFlag: false, albumsFlag: false, expected: false },
  ])(
    'reports an error when either catalogue query fails ($tracksFlag, $albumsFlag)',
    ({ tracksFlag, albumsFlag, expected }) => {
      queries.tracks.mockReturnValue({ isError: tracksFlag, isPending: false })
      queries.albums.mockReturnValue({ isError: albumsFlag, isPending: false })

      const { result } = render()

      expect(result.current.isError).toBe(expected)
      expect(result.current.isPending).toBe(false)
    },
  )

  it.each([
    { tracksFlag: true, albumsFlag: false, expected: true },
    { tracksFlag: false, albumsFlag: true, expected: true },
    { tracksFlag: false, albumsFlag: false, expected: false },
  ])(
    'stays pending while either catalogue query loads ($tracksFlag, $albumsFlag)',
    ({ tracksFlag, albumsFlag, expected }) => {
      queries.tracks.mockReturnValue({ isError: false, isPending: tracksFlag })
      queries.albums.mockReturnValue({ isError: false, isPending: albumsFlag })

      const { result } = render()

      expect(result.current.isPending).toBe(expected)
      expect(result.current.isError).toBe(false)
    },
  )
})
