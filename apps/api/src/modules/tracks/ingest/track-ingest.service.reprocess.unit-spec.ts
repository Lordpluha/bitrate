import { rm } from 'node:fs/promises'
import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import {
  makeCacheMock,
  makeProcessingAttemptRecorderMock,
  makeQueueMock,
  makeStorageMock,
  prismaMock,
  resetPrismaMock,
} from '@test/mocks'
import type { Queue } from 'bullmq'
import { buildTrack } from '../__tests__/fixtures/tracks.fixtures'
import { AudioConversionProducer } from '../processing/audio-conversion.producer'
import { downloadObjectToFile } from '../shared/audio-master'
import { TrackIngestService } from './track-ingest.service'

jest.mock('node:fs/promises', () => ({
  rm: jest.fn().mockResolvedValue(undefined as never),
  stat: jest.fn().mockResolvedValue({ size: 9_000 } as never),
}))

jest.mock('../shared/audio-master', () => ({
  storeMaster: jest.fn().mockResolvedValue(undefined as never),
  downloadObjectToFile: jest.fn().mockResolvedValue(undefined as never),
}))

const rmMock = rm as jest.MockedFunction<typeof rm>
const downloadMock = downloadObjectToFile as jest.MockedFunction<typeof downloadObjectToFile>

/** A track row as reprocess selects it. */
const storedTrack = { id: 'track-1', artistId: 'artist-7', audioUrl: 'audio.mp3' }

describe('TrackIngestService.reprocess', () => {
  let service: TrackIngestService
  let queue: jest.Mocked<Queue>
  let storage: jest.Mocked<StorageService>

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    queue = makeQueueMock()
    queue.add.mockResolvedValue({} as never)
    storage = makeStorageMock()
    service = new TrackIngestService(
      prismaMock,
      makeCacheMock(),
      new AudioConversionProducer(prismaMock, queue, makeProcessingAttemptRecorderMock()),
      storage,
    )
    prismaMock.track.findFirst.mockResolvedValue(storedTrack as never)
    prismaMock.track.update.mockResolvedValue(buildTrack() as never)
  })

  it('looks up only a live track, selecting the fields the job needs', async () => {
    await service.reprocess('track-1')

    expect(prismaMock.track.findFirst).toHaveBeenCalledWith({
      where: { id: 'track-1', deletedAt: null },
      select: { id: true, artistId: true, audioUrl: true },
    })
  })

  it('resets the processing state of exactly that track', async () => {
    await service.reprocess('track-1')

    expect(prismaMock.track.update).toHaveBeenCalledWith({
      where: { id: 'track-1' },
      data: {
        processingStatus: 'PROCESSING',
        processingError: null,
        processingStartedAt: null,
        processingFinishedAt: null,
      },
    })
  })

  it('enqueues the job for the artist that owns the stored track', async () => {
    await service.reprocess('track-1')

    expect(queue.add).toHaveBeenCalledWith(
      'convert-audio',
      expect.objectContaining({ trackId: 'track-1', artistId: 'artist-7' }),
      expect.anything(),
    )
  })

  it('force-removes the temporary probe copy after inspecting it', async () => {
    await service.reprocess('track-1')

    const probePath = downloadMock.mock.calls[0]?.[2] as string
    expect(probePath).toMatch(/probe-[0-9a-f-]{36}\.mp3$/)
    expect(rmMock).toHaveBeenCalledWith(probePath, { force: true })
  })

  it('still removes the probe copy when downloading the master fails', async () => {
    downloadMock.mockRejectedValueOnce(new Error('download failed') as never)

    await expect(service.reprocess('track-1')).rejects.toThrow('download failed')

    const probePath = downloadMock.mock.calls[0]?.[2] as string
    expect(rmMock).toHaveBeenCalledWith(probePath, { force: true })
    expect(queue.add).not.toHaveBeenCalled()
  })
})
