import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { SearchService } from './search.service'
import type { SearchOptions } from './search.types'

describe('SearchService.search filters, totals and cache key', () => {
  let service: SearchService
  let prisma: PrismaMock
  let cache: DeepMockProxy<CacheService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = mockDeep<CacheService>()
    cache.wrap.mockImplementation((_namespace, _key, _ttl, loader) => loader())
    service = new SearchService(prisma, cache)
  })

  /** The cache key a search with these arguments is stored under. */
  const keyFor = async (query: string, options: Partial<SearchOptions>) => {
    prisma.queryRaw.mockResolvedValue([])
    cache.wrap.mockClear()
    await service.search(query, options)
    return cache.wrap.mock.calls[0]?.[1]
  }

  /** Every SQL statement sent so far, with the bound values. */
  const sentQueries = () => prisma.queryRaw.mock.calls.map(([sql]) => sql as Prisma.Sql)

  it('trims genre and artist filters before binding them', async () => {
    prisma.queryRaw.mockResolvedValue([])

    await service.search('nova', { types: ['artists'], genre: '  house ', artist: ' kid ' })

    for (const sql of sentQueries()) {
      expect(sql.values).toContain('house')
      expect(sql.values).toContain('%kid%')
    }
  })

  it('drops blank genre and artist filters instead of filtering on them', async () => {
    prisma.queryRaw.mockResolvedValue([])

    await service.search('nova', { types: ['artists'], genre: '   ', artist: '  ' })

    for (const sql of sentQueries()) {
      expect(sql.sql).not.toContain('Genre')
      expect(sql.sql).not.toContain('AND a.username ILIKE')
    }
  })

  it('applies the year filter to album queries', async () => {
    prisma.queryRaw.mockResolvedValue([])

    await service.search('nova', { types: ['albums'], year: 2021 })

    for (const sql of sentQueries()) expect(sql.values).toContain(2021)
  })

  it('sums every bucket count into total', async () => {
    prisma.queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: 2 }])
      .mockResolvedValueOnce([{ count: 3 }])

    const result = await service.search('nova', { types: ['tracks', 'artists'] })

    expect(result.totals).toEqual({ tracks: 2, artists: 3 })
    expect(result.total).toBe(5)
  })

  it('serves the requested page and offsets the queries by it', async () => {
    prisma.queryRaw.mockResolvedValue([])

    const result = await service.search('nova', { types: ['artists'], page: 3, limit: 5 })

    expect(result.page).toBe(3)
    const listing = sentQueries().find((sql) => sql.sql.includes('LIMIT'))
    expect(listing?.values.slice(-2)).toEqual([5, 10])
  })

  it('shares one cache entry regardless of query case and type order', async () => {
    const first = await keyFor('Nova', { types: ['tracks', 'artists'] })
    const second = await keyFor('nova', { types: ['artists', 'tracks'] })

    expect(first).toBe(second)
    expect(JSON.parse(String(first))).toEqual(
      expect.objectContaining({ query: 'nova', types: ['artists', 'tracks'] }),
    )
  })

  it('keys different queries, types, pages and filters separately', async () => {
    const base = await keyFor('nova', { types: ['tracks'] })

    expect(await keyFor('rain', { types: ['tracks'] })).not.toBe(base)
    expect(await keyFor('nova', { types: ['albums'] })).not.toBe(base)
    expect(await keyFor('nova', { types: ['tracks'], page: 2 })).not.toBe(base)
    expect(await keyFor('nova', { types: ['tracks'], limit: 20 })).not.toBe(base)
    expect(await keyFor('nova', { types: ['tracks'], genre: 'house' })).not.toBe(base)
  })
})
