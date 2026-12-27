import { NS, TTL } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { CoListeningEngine } from '@modules/recommendations/serving/co-listening-engine.service'
import type { NotInterestedService } from '@modules/recommendations/taste/not-interested.service'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { DiscoveryService } from './discovery.service'
import type { PersonalTopService } from './personal-top.service'

describe('DiscoveryService browse categories', () => {
  let service: DiscoveryService
  let prisma: PrismaMock
  let cache: DeepMockProxy<CacheService>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    cache = mockDeep<CacheService>()
    cache.wrap.mockImplementation((_namespace, _key, _ttl, loader) => loader())
    service = new DiscoveryService(
      prisma,
      cache,
      mockDeep<PersonalTopService>(),
      mockDeep<NotInterestedService>(),
      mockDeep<CoListeningEngine>(),
    )
  })

  describe('getCategories', () => {
    it('pages genres by name with their content counts', async () => {
      const genres = [{ id: 'genre-1', name: 'Ambient' }]
      const listQuery = { query: 'genres' }
      const countQuery = { query: 'count' }
      prisma.genre.findMany.mockReturnValue(listQuery as never)
      prisma.genre.count.mockReturnValue(countQuery as never)
      prisma.$transaction.mockResolvedValue([genres, 41] as never)

      const result = await service.getCategories(3, 10)

      expect(result).toEqual({ data: genres, total: 41, page: 3, limit: 10 })
      expect(prisma.$transaction).toHaveBeenCalledWith([listQuery, countQuery])
      expect(prisma.genre.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
        skip: 20,
        take: 10,
        include: {
          _count: { select: { tracks: true, albums: true, artists: true } },
        },
      })
      expect(cache.wrap).toHaveBeenCalledWith(
        NS.BROWSE,
        'categories:3:10',
        TTL.LONG,
        expect.any(Function),
      )
    })

    it('uses the first page of twenty by default', async () => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      const result = await service.getCategories()

      expect(result).toEqual({ data: [], total: 0, page: 1, limit: 20 })
      expect(prisma.genre.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 20 }),
      )
    })
  })

  describe('getCategoryPlaylists', () => {
    it('pages public playlists holding tracks of the genre, most followed first', async () => {
      const playlists = [{ id: 'playlist-1' }]
      const listQuery = { query: 'playlists' }
      const countQuery = { query: 'count' }
      prisma.genre.findUnique.mockResolvedValue({ id: 'genre-7' } as never)
      prisma.playlist.findMany.mockReturnValue(listQuery as never)
      prisma.playlist.count.mockReturnValue(countQuery as never)
      prisma.$transaction.mockResolvedValue([playlists, 5] as never)

      const result = await service.getCategoryPlaylists('house', 2, 4)

      const where = {
        isPublic: true,
        deletedAt: null,
        tracks: { some: { track: { genres: { some: { genreId: 'genre-7' } } } } },
      }
      expect(result).toEqual({ data: playlists, total: 5, page: 2, limit: 4 })
      expect(prisma.genre.findUnique).toHaveBeenCalledWith({
        where: { slug: 'house' },
        select: { id: true },
      })
      expect(prisma.$transaction).toHaveBeenCalledWith([listQuery, countQuery])
      expect(prisma.playlist.findMany).toHaveBeenCalledWith({
        where,
        orderBy: [{ followersCount: 'desc' }, { updatedAt: 'desc' }],
        skip: 4,
        take: 4,
        include: {
          user: { select: { id: true, username: true, avatar: true } },
          _count: { select: { tracks: true } },
        },
      })
      expect(prisma.playlist.count).toHaveBeenCalledWith({ where })
      expect(cache.wrap).toHaveBeenCalledWith(
        NS.BROWSE,
        'category:house:2:4',
        TTL.MEDIUM,
        expect.any(Function),
      )
    })

    it('rejects an unknown category slug before listing playlists', async () => {
      prisma.genre.findUnique.mockResolvedValue(null)

      await expect(service.getCategoryPlaylists('nope')).rejects.toThrow(
        'errors.discovery.category_not_found',
      )
      expect(prisma.$transaction).not.toHaveBeenCalled()
    })
  })
})
