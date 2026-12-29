import { rm } from 'node:fs/promises'
import { resolveSafeMulterPath } from '@common/utils/multer-file'
import { NS } from '@infra/cache/cache.constants'
import type { CacheService } from '@infra/cache/cache.service'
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
import { parseFile } from 'music-metadata'
import { buildAudioFile, buildCoverFile, buildTrack } from '../__tests__/fixtures/tracks.fixtures'
import type { CreateTrackDto } from '../dtos/create-track.dto'
import { AudioConversionProducer } from '../processing/audio-conversion.producer'
import { storeMaster } from '../shared/audio-master'
import { getUploadTempDir } from '../shared/audio-scratch'
import { MAX_COVER_BYTES } from '../shared/track-audio.helpers'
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
const storeMasterMock = storeMaster as jest.MockedFunction<typeof storeMaster>
const parseFileMock = parseFile as jest.MockedFunction<typeof parseFile>
const dto = { title: 'Track title' } as CreateTrackDto

describe('TrackIngestService.create cleanup', () => {
  let service: TrackIngestService
  let cache: CacheService
  let queue: jest.Mocked<Queue>
  let storage: jest.Mocked<StorageService>

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    queue = makeQueueMock()
    storage = makeStorageMock()
    storage.deleteObject.mockResolvedValue(undefined as never)
    cache = makeCacheMock()
    service = new TrackIngestService(
      prismaMock,
      cache,
      new AudioConversionProducer(prismaMock, queue, makeProcessingAttemptRecorderMock()),
      storage,
    )
  })

  const deletedKeys = () => storage.deleteObject.mock.calls.map(([key]) => key)

  it('rejects an oversized cover before probing or uploading anything', async () => {
    const audioFile = buildAudioFile()
    const coverFile = buildCoverFile({ size: MAX_COVER_BYTES + 1 })

    await expect(service.create('artist-1', dto, audioFile, coverFile)).rejects.toThrow(
      'Image file is too large',
    )

    expect(parseFileMock).not.toHaveBeenCalled()
    expect(storeMasterMock).not.toHaveBeenCalled()
    expect(storage.upload).not.toHaveBeenCalled()
  })

  it('removes the stored cover but no master when the master upload fails', async () => {
    const audioFile = buildAudioFile()
    storeMasterMock.mockRejectedValueOnce(new Error('master upload failed') as never)

    await expect(service.create('artist-1', dto, audioFile, buildCoverFile())).rejects.toThrow(
      'master upload failed',
    )

    const coverKey = storage.upload.mock.calls[0]?.[0] as string
    expect(coverKey).toMatch(/^tracks\/covers\//)
    expect(deletedKeys()).toEqual([coverKey])
    expect(prismaMock.track.create).not.toHaveBeenCalled()
  })

  it('removes nothing from storage when only the master upload fails without a cover', async () => {
    storeMasterMock.mockRejectedValueOnce(new Error('master upload failed') as never)

    await expect(service.create('artist-1', dto, buildAudioFile())).rejects.toThrow(
      'master upload failed',
    )

    expect(storage.deleteObject).not.toHaveBeenCalled()
  })

  it('keeps the persisted track uploads when enqueueing fails after the row was written', async () => {
    const audioFile = buildAudioFile()
    const track = buildTrack()
    prismaMock.track.create.mockResolvedValue(track as never)
    prismaMock.track.update.mockResolvedValue(track as never)
    queue.add.mockRejectedValue(new Error('Redis unavailable') as never)

    await expect(service.create('artist-1', dto, audioFile, buildCoverFile())).rejects.toThrow(
      'Redis unavailable',
    )

    expect(storage.deleteObject).not.toHaveBeenCalled()
    expect(rmMock).not.toHaveBeenCalledWith(
      resolveSafeMulterPath(audioFile, getUploadTempDir()),
      expect.anything(),
    )
  })

  it('invalidates the track and search caches after a successful upload', async () => {
    prismaMock.track.create.mockResolvedValue(buildTrack() as never)
    queue.add.mockResolvedValue({} as never)

    await service.create('artist-1', dto, buildAudioFile())

    expect(cache.invalidate).toHaveBeenCalledWith(NS.TRACKS)
    expect(cache.invalidate).toHaveBeenCalledWith(NS.SEARCH)
  })
})
