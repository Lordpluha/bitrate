import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import * as Sentry from '@sentry/nestjs'
import { makeQueueMock, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Queue } from 'bullmq'
import { STUCK_PROCESSING_AFTER_MS, StuckTrackSweeper } from './stuck-tracks.sweeper'

const NOW = new Date('2026-11-06T12:00:00.000Z')

describe('StuckTrackSweeper — queries and outcomes', () => {
  let prisma: PrismaMock
  let releasePublishing: jest.Mocked<Queue>
  let sweeper: StuckTrackSweeper
  let warn: jest.SpiedFunction<Logger['warn']>
  let logError: jest.SpiedFunction<Logger['error']>

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    releasePublishing = makeQueueMock()
    releasePublishing.add.mockResolvedValue({} as never)
    sweeper = new StuckTrackSweeper(prisma, makeQueueMock(), releasePublishing)
    prisma.track.findMany.mockResolvedValue([{ id: 'track-1', audioUrl: 'source.wav' }] as never)
    prisma.track.updateMany.mockResolvedValue({ count: 1 } as never)
    prisma.releaseTrack.findFirst.mockResolvedValue(null)
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('waits ninety minutes before calling a track stuck', async () => {
    expect(STUCK_PROCESSING_AFTER_MS).toBe(5_400_000)

    await sweeper.sweep(NOW)

    expect(prisma.track.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          updatedAt: { lt: new Date('2026-11-06T10:30:00.000Z') },
        }),
      }),
    )
  })

  it('reads the oldest candidates first, with the fields the job id needs', async () => {
    await sweeper.sweep(NOW)

    expect(prisma.track.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: { id: true, audioUrl: true },
        orderBy: { updatedAt: 'asc' },
        take: 100,
      }),
    )
  })

  it('reports a failed track to Sentry, tagged and grouped as a stuck track', async () => {
    await sweeper.sweep(NOW)

    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error), {
      tags: { trackId: 'track-1' },
      fingerprint: ['audio-processing', 'STUCK'],
    })
  })

  it('warns once per failed track and once for the sweep total', async () => {
    await sweeper.sweep(NOW)

    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('stays quiet when nothing was failed', async () => {
    prisma.track.updateMany.mockResolvedValue({ count: 0 } as never)

    expect(await sweeper.sweep(NOW)).toBe(0)
    expect(warn).not.toHaveBeenCalled()
  })

  it('logs an error for a track it could not sweep', async () => {
    prisma.track.updateMany.mockRejectedValue(new Error('db down') as never)

    expect(await sweeper.sweep(NOW)).toBe(0)
    expect(logError).toHaveBeenCalledTimes(1)
  })

  it('looks up the release link of the failed track only', async () => {
    await sweeper.sweep(NOW)

    expect(prisma.releaseTrack.findFirst).toHaveBeenCalledWith({
      where: { trackId: 'track-1' },
      select: { releaseId: true },
    })
  })

  it('queues no release settlement when the track belongs to no release', async () => {
    expect(await sweeper.sweep(NOW)).toBe(1)
    expect(releasePublishing.add).not.toHaveBeenCalled()
  })
})
