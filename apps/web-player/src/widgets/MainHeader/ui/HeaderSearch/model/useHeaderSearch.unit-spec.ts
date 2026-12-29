import { act, renderHook } from '@testing-library/react'
import type { FormEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RecentSearch } from './headerSearch.types'
import { useHeaderSearch } from './useHeaderSearch'
import type { useSearchSuggestions } from './useSearchSuggestions'

type SuggestionsInput = Parameters<typeof useSearchSuggestions>[0]

const mocks = vi.hoisted(() => ({
  isAuthenticated: false,
  localRecent: [] as RecentSearch[],
  params: new URLSearchParams(),
  push: vi.fn(),
  rememberSearch: vi.fn(),
  serverHistory: undefined as { data: { query: string }[] } | undefined,
  useDebouncedValue: vi.fn(({ value }: { value: string }) => value),
  useSearchSuggestions: vi.fn((_input: SuggestionsInput) => ['suggestion']),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => mocks.params,
}))
vi.mock('@/shared/hooks', () => ({
  useAuth: () => ({ isAuthenticated: mocks.isAuthenticated }),
  useDebouncedValue: mocks.useDebouncedValue,
}))
vi.mock('@/shared/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}))
vi.mock('@/features/Search', () => ({
  useSearchHistory: () => ({ data: mocks.serverHistory }),
}))
vi.mock('./useRecentSearches', () => ({
  useRecentSearches: () => ({
    recentSearches: mocks.localRecent,
    rememberSearch: mocks.rememberSearch,
  }),
}))
vi.mock('./useSearchSuggestions', () => ({
  useSearchSuggestions: mocks.useSearchSuggestions,
}))

const formEvent = () => {
  const preventDefault = vi.fn()
  const event: Partial<FormEvent<HTMLFormElement>> = { preventDefault }
  return { event: event as FormEvent<HTMLFormElement>, preventDefault }
}

const lastSuggestionsInput = () => mocks.useSearchSuggestions.mock.lastCall?.[0]

afterEach(() => {
  mocks.isAuthenticated = false
  mocks.localRecent = []
  mocks.params = new URLSearchParams()
  mocks.serverHistory = undefined
  vi.clearAllMocks()
})

describe('useHeaderSearch state', () => {
  it('starts from the URL query, closed, and returns the suggestions', () => {
    mocks.params = new URLSearchParams('q=mix')
    const renderedQueries: string[] = []
    const { result } = renderHook(() => {
      const search = useHeaderSearch()
      renderedQueries.push(search.query)
      return search
    })

    expect(renderedQueries[0]).toBe('mix')
    expect(result.current.isFocused).toBe(false)
    expect(result.current.suggestions).toEqual(['suggestion'])
  })

  it('trims the query and debounces it before asking for suggestions', () => {
    const { result } = renderHook(() => useHeaderSearch())
    act(() => result.current.setQuery('  mix  '))

    expect(result.current.query).toBe('  mix  ')
    expect(result.current.trimmedQuery).toBe('mix')
    expect(mocks.useDebouncedValue).toHaveBeenLastCalledWith({
      delayMs: 300,
      value: 'mix',
    })
    expect(lastSuggestionsInput()).toEqual({
      debouncedQuery: 'mix',
      history: [],
      query: 'mix',
    })
  })

  it('follows later URL changes, and clears the query without q', () => {
    const { result, rerender } = renderHook(() => useHeaderSearch())
    mocks.params = new URLSearchParams('q=jazz')
    rerender()
    expect(result.current.query).toBe('jazz')

    mocks.params = new URLSearchParams()
    rerender()
    expect(result.current.query).toBe('')
  })
})

describe('useHeaderSearch recent searches', () => {
  it('shows account history, without case duplicates, at most eight', () => {
    mocks.isAuthenticated = true
    const queries = ['Rock', 'rock', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    mocks.serverHistory = { data: queries.map((query) => ({ query })) }
    const { result } = renderHook(() => useHeaderSearch())

    expect(result.current.recentSearches).toHaveLength(8)
    expect(result.current.recentSearches[0]).toEqual({
      query: 'Rock',
      subtitle: 'common.search',
      title: 'Rock',
    })
    const expected = ['Rock', ...queries.slice(2, 9)]
    expect(lastSuggestionsInput()?.history).toEqual(expected)
  })

  it('shows nothing while account history is still loading', () => {
    mocks.isAuthenticated = true
    mocks.localRecent = [{ subtitle: 'Search', title: 'local' }]
    const { result } = renderHook(() => useHeaderSearch())

    expect(result.current.recentSearches).toEqual([])
  })

  it("shows a guest this browser's searches, using the title without a query", () => {
    mocks.localRecent = [
      { query: 'q-one', subtitle: 'Search', title: 'One' },
      { href: '/artist/1', subtitle: 'Artist', title: 'Two' },
    ]
    const { result } = renderHook(() => useHeaderSearch())

    expect(result.current.recentSearches).toEqual(mocks.localRecent)
    expect(lastSuggestionsInput()?.history).toEqual(['q-one', 'Two'])
  })
})

describe('useHeaderSearch actions', () => {
  it('ignores a blank submit but still stops the page reload', () => {
    const { result } = renderHook(() => useHeaderSearch())
    act(() => result.current.setQuery('   '))
    const { event, preventDefault } = formEvent()
    act(() => result.current.submit(event))

    expect(preventDefault).toHaveBeenCalled()
    expect(mocks.rememberSearch).not.toHaveBeenCalled()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('remembers a submitted query, closes and opens its search page', () => {
    const { result } = renderHook(() => useHeaderSearch())
    act(() => {
      result.current.setQuery(' mix ')
      result.current.setIsFocused(true)
    })
    const { event, preventDefault } = formEvent()
    act(() => result.current.submit(event))

    expect(preventDefault).toHaveBeenCalled()
    expect(mocks.rememberSearch).toHaveBeenCalledWith({
      query: 'mix',
      subtitle: 'common.search',
      title: 'mix',
    })
    expect(result.current.isFocused).toBe(false)
    expect(mocks.push).toHaveBeenCalledWith('/main/search?q=mix')
  })

  it('selects a query suggestion by its query', () => {
    const { result } = renderHook(() => useHeaderSearch())
    act(() => result.current.setIsFocused(true))
    const item = { query: 'mix', subtitle: 'Search', title: 'Mix title' }
    act(() => result.current.select(item))

    expect(result.current.query).toBe('mix')
    expect(mocks.rememberSearch).toHaveBeenCalledWith(item)
    expect(result.current.isFocused).toBe(false)
    expect(mocks.push).toHaveBeenCalledWith('/main/search?q=mix')
  })

  it('opens a linked suggestion and falls back to its title', () => {
    const { result } = renderHook(() => useHeaderSearch())
    act(() =>
      result.current.select({
        href: '/main/artist/a1',
        subtitle: 'Artist',
        title: 'Artist',
      }),
    )

    expect(result.current.query).toBe('Artist')
    expect(mocks.push).toHaveBeenCalledWith('/main/artist/a1')
  })
})
