import { describe, expect, it } from 'vitest'
import type { Album } from '@/shared/api/schemas/catalog'
import { filterReleases } from './filterReleases'

const release = (id: string, type?: Album['type']): Album => ({
  id,
  title: id,
  cover: null,
  artistId: 'a1',
  type,
})

const releases = [
  release('lp', 'ALBUM'),
  release('single', 'SINGLE'),
  release('ep', 'EP'),
  release('untyped'),
  release('best-of', 'COMPILATION'),
]

const ids = (albums: Album[]) => albums.map(({ id }) => id)

describe('filterReleases', () => {
  it('keeps every release for popular releases', () => {
    expect(ids(filterReleases(releases, 'popular'))).toEqual([
      'lp',
      'single',
      'ep',
      'untyped',
      'best-of',
    ])
  })

  it('treats a release without a type as an album', () => {
    expect(ids(filterReleases(releases, 'albums'))).toEqual(['lp', 'untyped'])
  })

  it('puts singles, EPs and compilations under singles and EPs', () => {
    expect(ids(filterReleases(releases, 'singles'))).toEqual(['single', 'ep', 'best-of'])
  })
})
