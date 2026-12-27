import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { browseCategoriesQuery } from './browseCategoriesQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const categoryWith = (color: string | null) => ({
  id: 'c1',
  name: 'Synthwave',
  slug: 'synthwave',
  color,
  cover: null,
  description: null,
})

const stubCategories = (categories: unknown[]) =>
  api.GET.mockResolvedValue({
    data: { data: categories, total: categories.length, page: 1, limit: 100 },
    response: new Response(null),
  })

const fetchCategories = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    browseCategoriesQuery,
  )

/** The colour a category answered with `color` ends up with. */
const colorOf = async (color: string) => {
  stubCategories([categoryWith(color)])
  const [category] = await fetchCategories()
  return category?.color
}

describe('browseCategoriesQuery', () => {
  it('asks for every category in one page', async () => {
    stubCategories([])
    await fetchCategories()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/browse/categories', {
      params: { query: { page: 1, limit: 100 } },
    })
  })

  it('resolves to the validated categories', async () => {
    const category = categoryWith('#7c3aed')
    stubCategories([category])
    await expect(fetchCategories()).resolves.toEqual([category])
  })

  it.each(['#fff', '#7C3AED', '#7c3aed80'])('keeps the hex colour %s', async (color) => {
    await expect(colorOf(color)).resolves.toBe(color)
  })

  it.each(['red#fff', '#fffxyz', '#ff', '#7c3aed801', 'url(#fff)'])(
    'drops the non-hex colour %s',
    async (color) => {
      await expect(colorOf(color)).resolves.toBeNull()
    },
  )

  it('keeps the categories fresh for half an hour', () => {
    expect(browseCategoriesQuery.staleTime).toBe(30 * 60 * 1000)
  })

  it('keys the cache under the browse categories', () => {
    expect(browseCategoriesQuery.queryKey).toEqual(['browse', 'categories'])
  })
})
