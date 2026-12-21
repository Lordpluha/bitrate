import { describe, expect, it } from 'vitest'
import type { LibraryItem } from '@/widgets/library-panel/useLibraryItems'
import { arrangeLibrary } from './arrangeLibrary'

const item = (id: string, title: string, kind: LibraryItem['kind'] = 'playlist'): LibraryItem => ({
  id,
  kind,
  title,
  owner: null,
  coverUrl: null,
  href: `/main/${kind}/${id}`,
})

const items = [
  item('p1', 'Night Drive'),
  item('a1', 'afterglow', 'album'),
  item('p2', 'Échos'),
  item('p3', 'Static Lines'),
]

const ids = (list: LibraryItem[]) => list.map(({ id }) => id)

describe('arrangeLibrary', () => {
  it('keeps the library order for recents', () => {
    expect(ids(arrangeLibrary(items, { query: '', sort: 'recent' }))).toEqual([
      'p1',
      'a1',
      'p2',
      'p3',
    ])
  })

  it('sorts alphabetically, ignoring case and accents', () => {
    expect(ids(arrangeLibrary(items, { query: '', sort: 'alphabetical' }))).toEqual([
      'a1',
      'p2',
      'p1',
      'p3',
    ])
  })

  it('filters by title, ignoring case and surrounding spaces', () => {
    expect(ids(arrangeLibrary(items, { query: '  LINES ', sort: 'recent' }))).toEqual(['p3'])
  })

  it('narrows to one kind', () => {
    expect(ids(arrangeLibrary(items, { query: '', sort: 'recent', kind: 'album' }))).toEqual(['a1'])
  })

  it('keeps titles that differ only by case or accent in library order', () => {
    const twins = [item('u', 'Echo'), item('l', 'echo'), item('e', 'écho')]
    expect(ids(arrangeLibrary(twins, { query: '', sort: 'alphabetical' }))).toEqual(['u', 'l', 'e'])
  })
})
