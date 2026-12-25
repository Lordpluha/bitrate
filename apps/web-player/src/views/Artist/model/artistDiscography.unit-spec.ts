import { describe, expect, it } from 'vitest'

import {
  DISCOGRAPHY_FILTERS,
  EMPTY_FILTER_LABELS,
  getDiscographyReleases,
  getReleaseMetadata,
} from './artistDiscography'
import {
  createAlbum,
  createSingle,
  echoTranslate,
} from './artistDiscography.fixtures'

const ids = (releases: Array<{ id: string }>) => releases.map(({ id }) => id)

describe('discography filters', () => {
  it('offers popular, albums and singles in that order', () => {
    expect(DISCOGRAPHY_FILTERS).toEqual([
      { id: 'popular', labelKey: 'artist.popularReleases' },
      { id: 'albums', labelKey: 'artist.albums' },
      { id: 'singles', labelKey: 'artist.singles' },
    ])
  })

  it('has an empty-state label for every filter', () => {
    expect(EMPTY_FILTER_LABELS).toEqual({
      popular: 'artist.noReleases',
      albums: 'artist.noAlbums',
      singles: 'artist.noSingles',
    })
  })
})

describe('getReleaseMetadata', () => {
  it('shows the type and year of a dated album', () => {
    expect(
      getReleaseMetadata({
        releaseDate: '2024-06-15',
        releaseType: 'album',
        t: echoTranslate,
      }),
    ).toBe('artist.releaseMeta(album.type.album, 2024)')
  })

  it('shows the single type and year of a dated single', () => {
    expect(
      getReleaseMetadata({
        releaseDate: '2021-06-15',
        releaseType: 'single',
        t: echoTranslate,
      }),
    ).toBe('artist.releaseMeta(album.type.single, 2021)')
  })

  it('shows only the type when the release date is unknown', () => {
    expect(
      getReleaseMetadata({
        releaseDate: null,
        releaseType: 'album',
        t: echoTranslate,
      }),
    ).toBe('album.type.album')
  })

  it('shows only the type when the release date cannot be parsed', () => {
    expect(
      getReleaseMetadata({
        releaseDate: 'not a date',
        releaseType: 'single',
        t: echoTranslate,
      }),
    ).toBe('album.type.single')
  })
})

describe('getDiscographyReleases', () => {
  const albums = [
    createAlbum('undated', null),
    createAlbum('old', '2020-06-15'),
    createAlbum('new', '2023-06-15'),
  ]
  const tracks = [
    createSingle('mid', '2022-06-15'),
    createSingle('unknown', null),
    createSingle('latest', '2024-06-15'),
  ]

  it('wraps each album as an album release', () => {
    const { albums: releases } = getDiscographyReleases(albums, [])
    expect(releases).toContainEqual({
      album: albums[1],
      id: 'album:old',
      kind: 'album',
      releaseDate: '2020-06-15',
    })
  })

  it('wraps each track as a single that remembers its track position', () => {
    const { singles } = getDiscographyReleases([], tracks)
    expect(singles).toContainEqual({
      id: 'single:latest',
      index: 2,
      kind: 'single',
      releaseDate: '2024-06-15',
      track: tracks[2],
    })
  })

  it('sorts albums newest first with undated ones last', () => {
    expect(ids(getDiscographyReleases(albums, tracks).albums)).toEqual([
      'album:new',
      'album:old',
      'album:undated',
    ])
  })

  it('sorts singles newest first with undated ones last', () => {
    expect(ids(getDiscographyReleases(albums, tracks).singles)).toEqual([
      'single:latest',
      'single:mid',
      'single:unknown',
    ])
  })

  it('mixes albums and singles newest first in the popular list', () => {
    expect(ids(getDiscographyReleases(albums, tracks).popular)).toEqual([
      'single:latest',
      'album:new',
      'single:mid',
      'album:old',
      'album:undated',
      'single:unknown',
    ])
  })

  it('keeps undated releases in their original order', () => {
    const undated = [createAlbum('first', null), createAlbum('second', null)]
    expect(ids(getDiscographyReleases(undated, []).albums)).toEqual([
      'album:first',
      'album:second',
    ])
  })
})
