import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RecentSearch } from './headerSearch.types'
import { useRecentSearches } from './useRecentSearches'

const storageKey = 'bitrate:web-player:recent-searches'

const full: RecentSearch = {
  href: '/album/1',
  image: '/cover.jpg',
  query: 'night',
  subtitle: 'Album',
  title: 'Night',
}
const bare: RecentSearch = { subtitle: 'Search', title: 'jazz' }

const store = (value: unknown) =>
  window.localStorage.setItem(storageKey, JSON.stringify(value))

const stored = (): unknown =>
  JSON.parse(window.localStorage.getItem(storageKey) ?? 'null')

const mount = () => renderHook(() => useRecentSearches()).result

const makeSearches = (count: number): RecentSearch[] =>
  Array.from({ length: count }, (_, index) => ({
    subtitle: 'Search',
    title: `query ${index}`,
  }))

describe('useRecentSearches — loading', () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('starts empty when nothing is stored', () => {
    expect(mount().current.recentSearches).toEqual([])
  })

  it('loads valid stored searches with and without optional fields', () => {
    store([full, bare])
    expect(mount().current.recentSearches).toEqual([full, bare])
  })

  it.each([
    ['a numeric href', { ...bare, href: 1 }],
    ['a numeric image', { ...bare, image: 1 }],
    ['a numeric query', { ...bare, query: 1 }],
    ['a numeric title', { ...bare, title: 1 }],
    ['a numeric subtitle', { ...bare, subtitle: 1 }],
    ['no fields', {}],
    ['a primitive value', 'jazz'],
  ])('drops a stored entry with %s', (_, entry) => {
    store([entry, full])
    expect(mount().current.recentSearches).toEqual([full])
  })

  it('drops null entries but keeps the rest and the stored value', () => {
    store([null, full])
    expect(mount().current.recentSearches).toEqual([full])
    expect(stored()).toEqual([null, full])
  })

  it('loads at most eight stored searches', () => {
    store(makeSearches(10))
    expect(mount().current.recentSearches).toEqual(makeSearches(8))
  })

  it('ignores a stored value that is not a list', () => {
    store(full)
    expect(mount().current.recentSearches).toEqual([])
    expect(stored()).toEqual(full)
  })

  it('removes a corrupt stored value', () => {
    window.localStorage.setItem(storageKey, '{not json')
    expect(mount().current.recentSearches).toEqual([])
    expect(window.localStorage.getItem(storageKey)).toBeNull()
  })

  it('leaves an empty stored value alone', () => {
    window.localStorage.setItem(storageKey, '')
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem')
    expect(mount().current.recentSearches).toEqual([])
    expect(removeItem).not.toHaveBeenCalled()
  })
})

describe('useRecentSearches — remembering', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  it('puts a new search first and persists the list', () => {
    store([bare])
    const result = mount()
    act(() => result.current.rememberSearch(full))
    expect(result.current.recentSearches).toEqual([full, bare])
    expect(stored()).toEqual([full, bare])
  })

  it('replaces only the entry with the same title and subtitle', () => {
    const sameBoth = { subtitle: 'Album', title: 'Night' }
    const sameTitle = { subtitle: 'Song', title: 'Night' }
    const sameSubtitle = { subtitle: 'Album', title: 'Day' }
    store([sameTitle, sameBoth, sameSubtitle])
    const result = mount()
    act(() => result.current.rememberSearch(full))
    expect(result.current.recentSearches).toEqual([
      full,
      sameTitle,
      sameSubtitle,
    ])
  })

  it('keeps at most eight searches', () => {
    store(makeSearches(8))
    const result = mount()
    act(() => result.current.rememberSearch(full))
    expect(result.current.recentSearches).toEqual([full, ...makeSearches(7)])
    expect(stored()).toHaveLength(8)
  })
})
