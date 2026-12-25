import { NS } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { makeCacheMock, makeStorageMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { AudioConversionProducer } from '../processing/audio-conversion.producer'
import { ReleaseTrackService } from './release-track.service'

const NOW = new Date('2026-12-01T10:00:00.000Z')
const IDS = ['track-1', 'track-2']

describe('ReleaseTrackService catalogue visibility', () => {
  let tx: DeepMockProxy<Prisma.TransactionClient>
  let cache: CacheService
  let service: ReleaseTrackService

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    tx = mockDeep<Prisma.TransactionClient>()
    tx.track.updateMany.mockResolvedValue({ count: 2 })
    cache = makeCacheMock()
    service = new ReleaseTrackService(
      prismaMock,
      cache,
      mockDeep<AudioConversionProducer>(),
      makeStorageMock(),
    )
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('publishReleaseTracks', () => {
    it('publishes only ready, live, unblocked tracks and returns how many', async () => {
      tx.track.updateMany.mockResolvedValue({ count: 1 })

      const count = await service.publishReleaseTracks(tx, IDS, NOW)

      expect(count).toBe(1)
      expect(tx.track.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: IDS },
          processingStatus: 'READY',
          deletedAt: null,
          moderationBlockedAt: null,
        },
        data: { publishedAt: NOW },
      })
    })
  })

  describe('hideReleaseTracks', () => {
    it('unpublishes tracks no other live release still shows', async () => {
      await service.hideReleaseTracks(tx, IDS)

      expect(tx.track.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: IDS },
          releases: { none: { release: { deletedAt: null, status: 'RELEASED' } } },
        },
        data: { publishedAt: null },
      })
    })
  })

  describe('restoreSharedReleaseTracks', () => {
    it('republishes hidden, ready, unblocked tracks at the given time', async () => {
      await service.restoreSharedReleaseTracks(tx, IDS, NOW)

      expect(tx.track.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: IDS },
          deletedAt: null,
          moderationBlockedAt: null,
          processingStatus: 'READY',
          publishedAt: null,
        },
        data: { publishedAt: NOW },
      })
    })

    it('writes nothing for an empty list', async () => {
      await service.restoreSharedReleaseTracks(tx, [], NOW)

      expect(tx.track.updateMany).not.toHaveBeenCalled()
    })
  })

  describe('blockReleaseTracks', () => {
    it('blocks and unpublishes the tracks now', async () => {
      await service.blockReleaseTracks(tx, IDS)

      expect(tx.track.updateMany).toHaveBeenCalledWith({
        where: { id: { in: IDS } },
        data: { moderationBlockedAt: NOW, publishedAt: null },
      })
    })

    it('writes nothing for an empty list', async () => {
      await service.blockReleaseTracks(tx, [])

      expect(tx.track.updateMany).not.toHaveBeenCalled()
    })
  })

  describe('updateReleaseTrackDetails', () => {
    it('applies the approved change to every listed track', async () => {
      await service.updateReleaseTrackDetails(tx, IDS, { title: 'New title' })

      expect(tx.track.updateMany).toHaveBeenCalledWith({
        where: { id: { in: IDS } },
        data: { title: 'New title' },
      })
    })

    it('writes nothing for an empty list', async () => {
      await service.updateReleaseTrackDetails(tx, [], { cover: 'cover.webp' })

      expect(tx.track.updateMany).not.toHaveBeenCalled()
    })
  })

  describe('invalidateCatalogueCaches', () => {
    it('drops the track and search caches', async () => {
      await service.invalidateCatalogueCaches()

      expect(cache.invalidate).toHaveBeenCalledWith(NS.TRACKS)
      expect(cache.invalidate).toHaveBeenCalledWith(NS.SEARCH)
    })
  })
})
