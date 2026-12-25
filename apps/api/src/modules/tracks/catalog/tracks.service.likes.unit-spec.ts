import { NS } from '@infra/cache/cache.constants'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Prisma } from '@prisma/client'
import { makeCacheMock, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { buildTrack } from '../__tests__/fixtures/tracks.fixtures'
import { TrackNotFoundException } from '../errors'
import { TracksService } from './tracks.service'

const notFound = () =>
  new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })

describe('TracksService likes', () => {
  let service: TracksService
  let prisma: PrismaMock
  let cache: ReturnType<typeof makeCacheMock>

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    cache = makeCacheMock()
    service = new TracksService(prisma, cache)
  })

  describe('like', () => {
    it('should record the like of a public track and return the track', async () => {
      const track = buildTrack()
      prisma.track.findFirst.mockResolvedValue(track as never)

      await expect(service.like('user-1', 'track-1')).resolves.toBe(track)

      expect(prisma.track.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'track-1',
          processingStatus: 'READY',
          deletedAt: null,
          publishedAt: { not: null },
        },
      })
      expect(prisma.userLikedTrack.upsert).toHaveBeenCalledWith({
        where: { userId_trackId: { userId: 'user-1', trackId: 'track-1' } },
        update: {},
        create: { userId: 'user-1', trackId: 'track-1' },
      })
      expect(cache.invalidate).toHaveBeenCalledWith(NS.TRACKS)
    })

    it('should reject a track that is not public without recording a like', async () => {
      prisma.track.findFirst.mockResolvedValue(null as never)

      await expect(service.like('user-1', 'track-1')).rejects.toBeInstanceOf(TrackNotFoundException)
      expect(prisma.userLikedTrack.upsert).not.toHaveBeenCalled()
    })

    it('should report a track deleted mid-like as not found', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrack() as never)
      prisma.userLikedTrack.upsert.mockRejectedValue(notFound() as never)

      await expect(service.like('user-1', 'track-1')).rejects.toBeInstanceOf(TrackNotFoundException)
    })

    it('should pass other failures through unchanged', async () => {
      const failure = new Error('connection lost')
      prisma.track.findFirst.mockRejectedValue(failure as never)

      await expect(service.like('user-1', 'track-1')).rejects.toBe(failure)
    })
  })

  describe('unlike', () => {
    it("should remove the user's like of a live track and return the track", async () => {
      const track = buildTrack()
      prisma.track.findFirst.mockResolvedValue(track as never)

      await expect(service.unlike('user-1', 'track-1')).resolves.toBe(track)

      expect(prisma.track.findFirst).toHaveBeenCalledWith({
        where: { id: 'track-1', deletedAt: null },
      })
      expect(prisma.userLikedTrack.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', trackId: 'track-1' },
      })
      expect(cache.invalidate).toHaveBeenCalledWith(NS.TRACKS)
    })

    it('should reject a missing track without removing likes', async () => {
      prisma.track.findFirst.mockResolvedValue(null as never)

      await expect(service.unlike('user-1', 'track-1')).rejects.toBeInstanceOf(
        TrackNotFoundException,
      )
      expect(prisma.userLikedTrack.deleteMany).not.toHaveBeenCalled()
    })

    it('should report a track deleted mid-unlike as not found', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrack() as never)
      prisma.userLikedTrack.deleteMany.mockRejectedValue(notFound() as never)

      await expect(service.unlike('user-1', 'track-1')).rejects.toBeInstanceOf(
        TrackNotFoundException,
      )
    })

    it('should pass other failures through unchanged', async () => {
      const failure = new Error('connection lost')
      prisma.track.findFirst.mockRejectedValue(failure as never)

      await expect(service.unlike('user-1', 'track-1')).rejects.toBe(failure)
    })
  })
})
