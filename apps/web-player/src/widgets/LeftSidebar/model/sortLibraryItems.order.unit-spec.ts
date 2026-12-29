import { describe, expect, it } from 'vitest'
import type { LibraryMusicItem } from './library.types'
import {
  isLibrarySort,
  LIBRARY_SORTS,
  sortLibraryItems,
} from './sortLibraryItems'

const item = (id: string, title: string): LibraryMusicItem => ({
  cover: '/c.jpg',
  id,
  title,
  tracksCount: 0,
  type: 'playlist',
  username: 'me',
})

const ids = (items: LibraryMusicItem[]) => items.map(({ id }) => id)

describe('isLibrarySort', () => {
  it.each(LIBRARY_SORTS)('accepts the stored order %s', (sort) => {
    expect(isLibrarySort(sort)).toBe(true)
  })

  it.each(['oldest', '', undefined, null, 1])(
    'rejects %s so the default order applies',
    (value) => {
      expect(isLibrarySort(value)).toBe(false)
    },
  )
})

describe('sortLibraryItems ordering', () => {
  it.each(LIBRARY_SORTS)(
    'lifts Liked Songs to the top from anywhere under %s',
    (sort) => {
      const items = [
        item('a', 'Alpha'),
        item('b', 'Beta'),
        item('liked-songs', 'Zulu'),
      ]

      expect(ids(sortLibraryItems({ items, sort }))[0]).toBe('liked-songs')
      expect(
        ids(sortLibraryItems({ items: [...items].reverse(), sort }))[0],
      ).toBe('liked-songs')
    },
  )

  it('treats titles differing only in case or accents as equal, keeping their order', () => {
    const items = [
      item('upper', 'Ecco'),
      item('lower', 'ecco'),
      item('accent', 'écco'),
    ]

    expect(ids(sortLibraryItems({ items, sort: 'title' }))).toEqual([
      'upper',
      'lower',
      'accent',
    ])
  })

  it('does not reorder the caller list', () => {
    const items = [item('b', 'Beta'), item('a', 'Alpha')]

    sortLibraryItems({ items, sort: 'title' })

    expect(ids(items)).toEqual(['b', 'a'])
  })
})
