import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { TrackIngestService, TrackReencryptionService } from '@modules/tracks'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'

import {
  buildTrack,
  buildTrackWithArtist,
  buildTrackWithDetail,
} from './__tests__/fixtures/admin-tracks.fixtures'
import { AdminTracksService } from './admin-tracks.service'
import { DELETED_AT_SELECT, TRACK_ROW_SELECT } from './orm'

describe('AdminTracksService queries', () => {
  let service: AdminTracksService
  let prisma: PrismaMock
  let transaction: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    transaction = mockDeep<Prisma.TransactionClient>()
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(transaction),
    )
    const trackUpload = { reprocess: jest.fn() } as unknown as TrackIngestService
    service = new AdminTracksService(prisma, trackUpload, {} as unknown as TrackReencryptionService)
  })

  describe('findById', () => {
    it('flattens credits, genres and albums into the detail shape', async () => {
      const genre = { id: 'g1', name: 'House', slug: 'house' }
      const track = {
        ...buildTrackWithDetail({ id: 'track-1' }),
        artists: [{ artistId: 'a2', artist: { username: 'feat' }, isPrimary: false, position: 1 }],
        genres: [{ genre }],
        albums: [{ album: { id: 'al1', title: 'LP' }, trackNumber: 4, discNumber: 2 }],
      }
      prisma.track.findFirst.mockResolvedValue(track as never)
      prisma.moderationReport.count.mockResolvedValue(0)

      const result = await service.findById('track-1')

      expect(result.artists).toEqual([
        { artistId: 'a2', username: 'feat', isPrimary: false, position: 1 },
      ])
      expect(result.genres).toEqual([genre])
      expect(result.albums).toEqual([{ id: 'al1', title: 'LP', trackNumber: 4, discNumber: 2 }])
    })

    it('counts only the open reports against this track', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrackWithDetail({ id: 'track-1' }) as never)
      prisma.moderationReport.count.mockResolvedValue(0)

      await service.findById('track-1')

      expect(prisma.moderationReport.count).toHaveBeenCalledWith({
        where: { entityType: 'track', entityId: 'track-1', status: 'OPEN' },
      })
    })
  })

  describe('findProcessingAttempts', () => {
    it('checks the track exists and counts only its attempts', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrack({ id: 'track-1' }) as never)
      prisma.trackProcessingAttempt.findMany.mockResolvedValue([])
      prisma.trackProcessingAttempt.count.mockResolvedValue(0)

      await service.findProcessingAttempts('track-1', {})

      expect(prisma.track.findFirst).toHaveBeenCalledWith({
        where: { id: 'track-1' },
        select: { id: true },
      })
      expect(prisma.trackProcessingAttempt.count).toHaveBeenCalledWith({
        where: { trackId: 'track-1' },
      })
    })
  })

  describe('reprocess', () => {
    it('reads the deletion state of that track', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrack({ id: 'track-1' }) as never)

      await service.reprocess('track-1')

      expect(prisma.track.findFirst).toHaveBeenCalledWith({
        where: { id: 'track-1' },
        select: DELETED_AT_SELECT,
      })
    })
  })

  describe('restore', () => {
    it('reads the current state and the restored row of that track', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrack({ deletedAt: new Date() }) as never)
      transaction.track.updateMany.mockResolvedValue({ count: 1 })
      transaction.track.findFirstOrThrow.mockResolvedValue(
        buildTrackWithArtist({ id: 'track-1' }) as never,
      )

      await service.restore('track-1', 'staff-1', 'appeal accepted', { requestId: 'req-1' })

      expect(prisma.track.findFirst).toHaveBeenCalledWith({
        where: { id: 'track-1' },
        select: { deletedAt: true },
      })
      expect(transaction.track.findFirstOrThrow).toHaveBeenCalledWith({
        where: { id: 'track-1' },
        select: TRACK_ROW_SELECT,
      })
    })

    it('audits the restoring operator and the stated reason', async () => {
      prisma.track.findFirst.mockResolvedValue(buildTrack({ deletedAt: new Date() }) as never)
      transaction.track.updateMany.mockResolvedValue({ count: 1 })
      transaction.track.findFirstOrThrow.mockResolvedValue(
        buildTrackWithArtist({ id: 'track-1' }) as never,
      )

      await service.restore('track-1', 'staff-1', 'appeal accepted')

      expect(transaction.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            staffId: 'staff-1',
            entityId: 'track-1',
            metadata: expect.objectContaining({ reason: 'appeal accepted' }),
          }),
        }),
      )
    })
  })
})
