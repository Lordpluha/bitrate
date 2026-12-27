import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { ARTIST_AGREEMENT_VERSION } from '@common/legal'
import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import {
  makeCacheMock,
  makeStorageMock,
  type PrismaMock,
  prismaMock,
  resetPrismaMock,
  untypedSpy,
} from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { AudioConversionProducer } from '../processing/audio-conversion.producer'
import { downloadObjectToFile, storeMaster } from '../shared/audio-master'
import { getUploadTempDir } from '../shared/audio-scratch'
import {
  type AttachReleaseTrack,
  type ReleaseRecordingInput,
  ReleaseTrackService,
} from './release-track.service'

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
const downloadMock = downloadObjectToFile as jest.MockedFunction<typeof downloadObjectToFile>

const OWNER = 'artist-owner'

const buildRecording = (overrides: Partial<ReleaseRecordingInput> = {}): ReleaseRecordingInput => ({
  title: 'Night Drive',
  duration: 200,
  isrc: 'UAAAA2600001',
  sourceKey: 'releases/draft-1/master.flac',
  contentType: 'audio/flac',
  featuredArtistIds: ['artist-feat-1', 'artist-feat-2'],
  genreIds: ['genre-1', 'genre-2'],
  ...overrides,
})

/** The `data` the service passed to `tx.track.create`. */
type CreatedTrackArgs = { data: Record<string, unknown>; select: Record<string, unknown> }

describe('ReleaseTrackService.createReleaseTrack', () => {
  let prisma: PrismaMock
  let tx: DeepMockProxy<Prisma.TransactionClient>
  let storage: jest.Mocked<StorageService>
  let conversions: DeepMockProxy<AudioConversionProducer>
  let attach: jest.Mock<AttachReleaseTrack>
  let service: ReleaseTrackService

  const createdArgs = () => tx.track.create.mock.calls[0]?.[0] as unknown as CreatedTrackArgs
  const sourceFileName = () => createdArgs().data.audioUrl as string

  beforeEach(() => {
    jest.clearAllMocks()
    resetPrismaMock()
    prisma = prismaMock
    tx = mockDeep<Prisma.TransactionClient>()
    tx.track.create.mockResolvedValue({ id: 'track-1' } as never)
    prisma.$transaction.mockImplementation(async (callback: unknown) =>
      (callback as (client: Prisma.TransactionClient) => unknown)(tx),
    )
    storage = makeStorageMock()
    storage.deleteObject.mockResolvedValue(undefined as never)
    conversions = mockDeep<AudioConversionProducer>()
    attach = jest.fn<AttachReleaseTrack>().mockResolvedValue(undefined)
    service = new ReleaseTrackService(prisma, makeCacheMock(), conversions, storage)
  })

  it('creates an unpublished, processing track crediting the owner first', async () => {
    await service.createReleaseTrack(OWNER, 'cover.webp', buildRecording(), attach)

    const args = createdArgs()
    expect(args.select).toEqual({ id: true })
    expect(args.data).toEqual(
      expect.objectContaining({
        artistId: OWNER,
        title: 'Night Drive',
        cover: 'cover.webp',
        duration: 200,
        isrc: 'UAAAA2600001',
        rightsConfirmedVersion: ARTIST_AGREEMENT_VERSION,
        rightsConfirmedAt: expect.any(Date),
        processingStatus: 'PROCESSING',
        publishedAt: null,
        artists: {
          create: [
            { artistId: OWNER, position: 0, isPrimary: true },
            { artistId: 'artist-feat-1', position: 1, isPrimary: false },
            { artistId: 'artist-feat-2', position: 2, isPrimary: false },
          ],
        },
        genres: { create: [{ genreId: 'genre-1' }, { genreId: 'genre-2' }] },
      }),
    )
  })

  it('names the copied master by a fresh file name with the source extension', async () => {
    await service.createReleaseTrack(OWNER, null, buildRecording(), attach)

    const fileName = sourceFileName()
    expect(fileName).toMatch(/^[0-9a-f-]{36}\.flac$/)
    const tempPath = join(getUploadTempDir(), `release-${fileName}`)
    expect(downloadMock).toHaveBeenCalledWith(storage, 'releases/draft-1/master.flac', tempPath)
    expect(storeMasterMock).toHaveBeenCalledWith({
      storage,
      key: `masters/${fileName}`,
      filePath: tempPath,
      contentType: 'audio/flac',
    })
    expect(rmMock).toHaveBeenCalledWith(tempPath, { force: true })
  })

  it('falls back to the probed duration when the recording has none', async () => {
    await service.createReleaseTrack(OWNER, null, buildRecording({ duration: null }), attach)

    expect(createdArgs().data.duration).toBe(100)
  })

  it('links the new track inside the same transaction and returns its pending conversion', async () => {
    const result = await service.createReleaseTrack(OWNER, null, buildRecording(), attach)

    expect(untypedSpy(attach)).toHaveBeenCalledWith(tx, 'track-1')
    expect(result).toEqual({
      trackId: 'track-1',
      conversion: {
        trackId: 'track-1',
        artistId: OWNER,
        sourceFileName: sourceFileName(),
        bitrates: ['128k'],
        trigger: 'UPLOAD',
        input: {
          bytes: 9_000,
          codec: null,
          container: null,
          bitrateKbps: 128,
          durationSec: 100,
        },
      },
    })
    expect(conversions.enqueue).not.toHaveBeenCalled()
  })

  it('removes the temp file even when the master cannot be downloaded', async () => {
    downloadMock.mockRejectedValueOnce(new Error('storage down'))

    await expect(service.createReleaseTrack(OWNER, null, buildRecording(), attach)).rejects.toThrow(
      'storage down',
    )

    expect(rmMock).toHaveBeenCalledWith(expect.stringContaining('release-'), { force: true })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('deletes the copied master and rethrows when the track cannot be created', async () => {
    attach.mockRejectedValueOnce(new Error('link failed'))

    await expect(service.createReleaseTrack(OWNER, null, buildRecording(), attach)).rejects.toThrow(
      'link failed',
    )

    expect(storage.deleteObject).toHaveBeenCalledWith(`masters/${sourceFileName()}`)
  })
})

describe('ReleaseTrackService.startReleaseConversion', () => {
  it('queues the conversion it is given', async () => {
    const conversions = mockDeep<AudioConversionProducer>()
    const cache = makeCacheMock()
    const service = new ReleaseTrackService(prismaMock, cache, conversions, makeStorageMock())
    const conversion = {
      trackId: 'track-1',
      artistId: OWNER,
      sourceFileName: 'file.flac',
      bitrates: ['128k'],
      trigger: 'UPLOAD' as const,
      input: { bytes: 1, codec: null, container: null, bitrateKbps: 128, durationSec: 1 },
    }

    await service.startReleaseConversion(conversion)

    expect(conversions.enqueue).toHaveBeenCalledWith(conversion)
  })
})
