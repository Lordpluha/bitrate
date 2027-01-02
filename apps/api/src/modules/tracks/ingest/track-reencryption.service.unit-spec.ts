import { audioConversionJobId, parseConvertAudioJob } from '@infra/queues/audio-processing.queue'
import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import {
  makeCacheMock,
  makeProcessingAttemptRecorderMock,
  makeQueueMock,
  makeStorageMock,
  type PrismaMock,
  prismaMock,
  resetPrismaMock,
} from '@test/mocks'
import type { Queue } from 'bullmq'
import { AudioConversionProducer } from '../processing/audio-conversion.producer'
import { getMasterKey } from '../shared/audio-storage-keys'
import { TrackReencryptionService } from './track-reencryption.service'

const KEK = 'e'.repeat(64)

const track = (id: string) => ({
  id,
  artistId: 'artist-1',
  audioUrl: `${id}.mp3`,
  audioFiles: [{ bitrate: 192 }, { bitrate: 128 }, { bitrate: 192 }],
})

describe('TrackReencryptionService (#744)', () => {
  let prisma: PrismaMock
  let queue: jest.Mocked<Queue>
  let storage: jest.Mocked<StorageService>
  let kek: string | undefined
  let service: TrackReencryptionService

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    queue = makeQueueMock()
    queue.add.mockResolvedValue({} as never)
    queue.getJob.mockResolvedValue(undefined as never)
    storage = makeStorageMock()
    storage.exists.mockResolvedValue(true as never)
    kek = KEK
    prisma.track.findMany.mockResolvedValue([track('t1'), track('t2')] as never)
    prisma.track.count.mockResolvedValue(7)
    service = new TrackReencryptionService(
      prisma,
      new AudioConversionProducer(prisma, queue, makeProcessingAttemptRecorderMock()),
      storage,
      makeCacheMock(),
      { get: () => kek } as never,
    )
  })

  it('queues keep-published jobs with their own generation for unencrypted published tracks', async () => {
    const result = await service.queueBatch({ limit: 2 })

    expect(result).toEqual({ queued: 2, skipped: 0, remaining: 7 })
    expect(prisma.track.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          processingStatus: 'READY',
          deletedAt: null,
          contentKey: null,
          audioFiles: { some: { format: 'cmaf' } },
        }),
        orderBy: { id: 'asc' },
      }),
    )
    const [, payload] = queue.add.mock.calls[0] ?? []
    expect(payload).toMatchObject({
      trackId: 't1',
      sourceFileName: 't1.mp3',
      trigger: 'REPROCESS',
      keepPublished: true,
      generation: expect.stringMatching(/^[0-9a-f]{16}$/),
    })
    expect(prisma.track.update).not.toHaveBeenCalled()
    expect(prisma.track.updateMany).not.toHaveBeenCalled()
  })

  it('skips a track whose conversion is still queued or running, and one without its master', async () => {
    // t1 still has a running conversion; t2's master is gone. Keyed by track, not by call order.
    queue.getJob.mockImplementation((async (jobId: string) =>
      jobId === audioConversionJobId('t1', 't1.mp3')
        ? { getState: async () => 'active' }
        : undefined) as never)
    storage.exists.mockImplementation(
      (async (key: string) => key !== getMasterKey('t2.mp3')) as never,
    )

    const result = await service.queueBatch({ limit: 2 })

    expect(result).toMatchObject({ queued: 0, skipped: 2 })
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('reads on past tracks it cannot queue, so they never hold back the ones behind them', async () => {
    storage.exists.mockImplementation(
      (async (key: string) => key !== getMasterKey('t1.mp3')) as never,
    )

    const result = await service.queueBatch({ limit: 1 })

    expect(result).toMatchObject({ queued: 1, skipped: 1 })
    expect(queue.add.mock.calls.map(([, payload]) => payload.trackId)).toEqual(['t2'])
  })

  it('continues after the last id when a full page held nothing to queue', async () => {
    const lost = Array.from({ length: 25 }, (_, index) => track(`lost-${index}`))
    prisma.track.findMany
      .mockResolvedValueOnce(lost as never)
      .mockResolvedValueOnce([track('found')] as never)
    storage.exists.mockImplementation(
      (async (key: string) => key === getMasterKey('found.mp3')) as never,
    )

    const result = await service.queueBatch({ limit: 25 })

    expect(result).toMatchObject({ queued: 1, skipped: 25 })
    expect(prisma.track.findMany).toHaveBeenCalledTimes(2)
    expect(prisma.track.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ contentKey: null, id: { gt: 'lost-24' } }),
      }),
    )
  })

  it('stops as soon as the limit is queued', async () => {
    const result = await service.queueBatch({ limit: 1 })

    expect(result).toMatchObject({ queued: 1, skipped: 0 })
    expect(queue.add).toHaveBeenCalledTimes(1)
  })

  it('never downloads a master, so the request cannot outlast the proxy timeout', async () => {
    await service.queueBatch({ limit: 2 })

    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it('keeps the bitrates the track is served in', async () => {
    await service.queueBatch({ limit: 1 })

    const [, payload] = queue.add.mock.calls[0] ?? []
    expect(payload.bitrates).toEqual(['128k', '192k'])
    expect(parseConvertAudioJob(payload).success).toBe(true)
  })

  describe('when the last conversion of t1 failed', () => {
    const remove = jest.fn()

    beforeEach(() => {
      queue.getJob.mockImplementation((async (jobId: string) =>
        jobId === audioConversionJobId('t1', 't1.mp3')
          ? { getState: async () => 'failed', remove }
          : undefined) as never)
    })

    it('gives the place to a track that has not failed', async () => {
      const result = await service.queueBatch({ limit: 1 })

      expect(result).toMatchObject({ queued: 1, skipped: 0 })
      expect(queue.add.mock.calls.map(([, payload]) => payload.trackId)).toEqual(['t2'])
    })

    it('tries it again, last, when there is room', async () => {
      const result = await service.queueBatch({ limit: 2 })

      expect(result).toMatchObject({ queued: 2, skipped: 0 })
      expect(queue.add.mock.calls.map(([, payload]) => payload.trackId)).toEqual(['t2', 't1'])
      expect(remove).toHaveBeenCalledTimes(1)
    })
  })

  it('counts the unencrypted published tracks', async () => {
    await expect(service.countRemaining()).resolves.toBe(7)
    expect(prisma.track.count).toHaveBeenCalledWith({
      where: expect.objectContaining({ processingStatus: 'READY', contentKey: null }),
    })
  })

  it('refuses to run without a key-encryption key, which would publish clear files again', async () => {
    kek = undefined

    await expect(service.queueBatch({ limit: 2 })).rejects.toThrow(ConflictException)
    expect(queue.add).not.toHaveBeenCalled()
  })

  it('leaves a published track as it is when its job cannot be queued', async () => {
    queue.add.mockRejectedValueOnce(new Error('redis down') as never)

    await expect(service.queueBatch({ limit: 1 })).rejects.toThrow('redis down')
    expect(prisma.track.update).not.toHaveBeenCalled()
  })
})
