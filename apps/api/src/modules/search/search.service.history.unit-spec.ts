import type { CacheService } from '@infra/cache/cache.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { SearchHistory } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { SearchService } from './search.service'

const NOW = new Date('2026-06-01T12:00:00Z').getTime()

/** A history row for the given query searched `ageMs` before now. */
const entry = (query: string, ageMs: number): SearchHistory => ({
  id: 'h1',
  userId: 'user-1',
  query,
  entityType: null,
  entityId: null,
  searchedAt: new Date(NOW - ageMs),
})

describe('SearchService history', () => {
  let service: SearchService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    const cache = mockDeep<CacheService>()
    cache.wrap.mockImplementation((_namespace, _key, _ttl, loader) => loader())
    service = new SearchService(prisma, cache)
    prisma.queryRaw.mockResolvedValue([])
    prisma.userSettings.findUnique.mockResolvedValue(null)
    jest.spyOn(Date, 'now').mockReturnValue(NOW)
  })

  afterEach(() => {
    jest.mocked(Date.now).mockRestore()
  })

  describe('recording searches', () => {
    it('records nothing for a guest', async () => {
      await service.search('nova', { types: ['tracks'] })

      expect(prisma.searchHistory.findFirst).not.toHaveBeenCalled()
      expect(prisma.searchHistory.create).not.toHaveBeenCalled()
    })

    it('records the trimmed query for a signed-in user', async () => {
      prisma.searchHistory.findFirst.mockResolvedValue(null)

      await service.search('  Nova  ', { types: ['tracks'], userId: 'user-1' })

      expect(prisma.searchHistory.findFirst).toHaveBeenCalledWith({
        where: { userId: 'user-1', query: { equals: 'Nova', mode: 'insensitive' } },
        orderBy: { searchedAt: 'desc' },
      })
      expect(prisma.searchHistory.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', query: 'Nova' },
      })
    })

    it('truncates very long queries to 200 characters', async () => {
      prisma.searchHistory.findFirst.mockResolvedValue(null)

      await service.search(` ${'a'.repeat(300)}`, { types: ['tracks'], userId: 'user-1' })

      expect(prisma.searchHistory.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', query: 'a'.repeat(200) },
      })
    })

    it('skips a repeat of the same query inside the dedupe window', async () => {
      prisma.searchHistory.findFirst.mockResolvedValue(entry('nova', 30_000))

      await service.search('nova', { types: ['tracks'], userId: 'user-1' })

      expect(prisma.searchHistory.create).not.toHaveBeenCalled()
    })

    it.each([60_000, 61_000])('records a repeat %ims after the last one', async (ageMs) => {
      prisma.searchHistory.findFirst.mockResolvedValue(entry('nova', ageMs))

      await service.search('nova', { types: ['tracks'], userId: 'user-1' })

      expect(prisma.searchHistory.create).toHaveBeenCalledTimes(1)
    })
  })

  describe('getHistory', () => {
    it('returns one page of the user history, newest first', async () => {
      const rows = [entry('nova', 0)]
      prisma.searchHistory.findMany.mockResolvedValue(rows)
      prisma.searchHistory.count.mockResolvedValue(42)
      prisma.$transaction.mockImplementation(((ops: Promise<unknown>[]) =>
        Promise.all(ops)) as never)

      const result = await service.getHistory('user-1', 3, 10)

      expect(result).toEqual({ data: rows, total: 42, page: 3, limit: 10 })
      expect(prisma.searchHistory.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { searchedAt: 'desc' },
        skip: 20,
        take: 10,
      })
      expect(prisma.searchHistory.count).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
    })

    it('starts at the first page by default', async () => {
      prisma.searchHistory.findMany.mockResolvedValue([])
      prisma.searchHistory.count.mockResolvedValue(0)
      prisma.$transaction.mockImplementation(((ops: Promise<unknown>[]) =>
        Promise.all(ops)) as never)

      const result = await service.getHistory('user-1')

      expect(result).toEqual({ data: [], total: 0, page: 1, limit: 20 })
      expect(prisma.searchHistory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 20 }),
      )
    })
  })

  describe('clearHistory', () => {
    it('deletes only the given user history', async () => {
      await service.clearHistory('user-1')

      expect(prisma.searchHistory.deleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
    })
  })
})
