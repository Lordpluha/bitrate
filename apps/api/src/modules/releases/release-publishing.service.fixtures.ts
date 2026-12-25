import { jest } from '@jest/globals'
import type { AlbumsService } from '@modules/albums/albums.service'
import type { NotificationsProducer } from '@modules/notifications'
import type { ReleaseTrackService, TrackIngestService } from '@modules/tracks/ingest'
import { Logger } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Queue } from 'bullmq'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { ReleasePublishingService } from './release-publishing.service'

export const OWNER = '0199aee0-0000-7000-8000-0000000000a1'
export const RELEASE = '0199aee0-0000-7000-8000-000000000001'
export const VERSION = { expectedUpdatedAt: '2026-10-27T10:00:00.000Z' }
export const NOW = new Date('2026-10-27T12:00:00.000Z')
export const SUMMARY = { id: RELEASE, title: 'Night Signal', status: 'READY' as const }

export type PublishingHarness = {
  prisma: PrismaMock
  tx: DeepMockProxy<Prisma.TransactionClient>
  tracks: DeepMockProxy<ReleaseTrackService>
  trackIngest: DeepMockProxy<TrackIngestService>
  albums: DeepMockProxy<AlbumsService>
  notifications: DeepMockProxy<NotificationsProducer>
  queue: DeepMockProxy<Queue>
  warn: jest.SpiedFunction<Logger['warn']>
  service: ReleasePublishingService
}

/**
 * A publishing service over mocked collaborators, with time frozen at `NOW`. The transaction
 * client answers compilation-source checks as if every requested source were available.
 */
export function createPublishingHarness(): PublishingHarness {
  jest.useFakeTimers({ now: NOW })
  resetPrismaMock()
  const tx = mockDeep<Prisma.TransactionClient>()
  tx.release.updateMany.mockResolvedValue({ count: 1 })
  tx.track.count.mockImplementation(((args: { where: { id: { in: string[] } } }) =>
    Promise.resolve(args.where.id.in.length)) as never)
  prismaMock.$transaction.mockImplementation(async (callback) => {
    if (typeof callback !== 'function') throw new Error('Expected transaction')
    return await callback(tx)
  })
  const tracks = mockDeep<ReleaseTrackService>()
  const trackIngest = mockDeep<TrackIngestService>()
  const albums = mockDeep<AlbumsService>()
  const notifications = mockDeep<NotificationsProducer>()
  const queue = mockDeep<Queue>()
  const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
  const service = new ReleasePublishingService(
    prismaMock,
    tracks,
    trackIngest,
    albums,
    notifications,
    queue,
  )
  return {
    prisma: prismaMock,
    tx,
    tracks,
    trackIngest,
    albums,
    notifications,
    queue,
    warn,
    service,
  }
}

export function releasePublishingHarnessCleanup() {
  jest.useRealTimers()
  jest.restoreAllMocks()
}

/** The `where` of every compilation-source count the transaction ran. */
export function sourceChecks(tx: DeepMockProxy<Prisma.TransactionClient>) {
  return tx.track.count.mock.calls.map(([args]) => args?.where ?? {})
}
