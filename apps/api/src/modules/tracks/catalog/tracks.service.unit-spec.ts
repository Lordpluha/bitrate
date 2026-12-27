import { NS } from '@infra/cache/cache.constants'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { makeCacheMock, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildTrack } from '../__tests__/fixtures/tracks.fixtures'
import { TracksService } from './tracks.service'

describe('TracksService', () => {
  let service: TracksService
  let prisma: PrismaMock
  let cache: ReturnType<typeof makeCacheMock>

  const publicTrack = {
    processingStatus: 'READY' as const,
    deletedAt: null,
    publishedAt: { not: null },
  }

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    cache = makeCacheMock()
    service = new TracksService(prisma, cache)
  })

  describe('findAll', () => {
    it('should return paginated tracks', async () => {
      const tracks = [buildTrack()]
      prisma.$transaction.mockResolvedValue([tracks, 1] as never)

      const result = await service.findAll({ page: 1, limit: 10 })

      expect(prisma.$transaction).toHaveBeenCalled()
      expect(result).toEqual({ data: tracks, total: 1, page: 1, limit: 10 })
    })

    it('should filter by title when provided', async () => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      await service.findAll({ title: 'test' })

      expect(prisma.track.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            title: { contains: 'test', mode: 'insensitive' },
          }),
        }),
      )
    })

    it('should cache each filter combination under its own key', async () => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      await service.findAll({ page: 2, limit: 5, title: 'test', artistId: 'artist-1' })

      expect(cache.wrap).toHaveBeenCalledWith(
        NS.TRACKS,
        'list:2:5:test:artist-1',
        expect.any(Number),
        expect.any(Function),
      )
    })

    it('should list and count the same public tracks of an artist, newest first', async () => {
      prisma.$transaction.mockResolvedValue([[], 0] as never)

      await service.findAll({ artistId: 'artist-1' })

      const where = { ...publicTrack, artistId: 'artist-1' }
      expect(prisma.track.findMany).toHaveBeenCalledWith({
        skip: 0,
        where,
        take: 10,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      })
      expect(prisma.track.count).toHaveBeenCalledWith({ where })
    })
  })

  describe('findLikedTracks', () => {
    it('should query tracks liked by user', async () => {
      const track = buildTrack()
      const likedAt = new Date()
      prisma.$transaction.mockResolvedValue([[{ track, createdAt: likedAt }], 1] as never)

      const result = await service.findLikedTracks('user-1', { page: 1, limit: 10 })

      expect(prisma.userLikedTrack.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', track: publicTrack },
        include: { track: true },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      })
      expect(prisma.userLikedTrack.count).toHaveBeenCalledWith({
        where: { userId: 'user-1', track: publicTrack },
      })
      expect(result).toEqual({
        data: [{ ...track, likedAt }],
        total: 1,
        page: 1,
        limit: 10,
      })
    })
  })

  describe('findTrackById', () => {
    it('should return track by id', async () => {
      const track = buildTrack()
      prisma.track.findFirst.mockResolvedValue(track as never)

      const result = await service.findTrackById('track-1')

      expect(prisma.track.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'track-1',
          processingStatus: 'READY',
          deletedAt: null,
          publishedAt: { not: null },
        },
      })
      expect(result).toBe(track)
    })
  })
})
