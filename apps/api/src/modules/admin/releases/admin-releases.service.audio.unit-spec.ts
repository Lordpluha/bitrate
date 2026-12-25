import { Readable } from 'node:stream'
import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { ReleaseChangeReviewService } from '@modules/releases/release-change-review.service'
import type { ReleaseChangesService } from '@modules/releases/release-changes.service'
import type { ReleasePublishingService } from '@modules/releases/release-publishing.service'
import { NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { AdminReleasesService } from './admin-releases.service'

const RELEASE_ID = 'release-1'
const TRACK_ID = 'draft-1'

describe('AdminReleasesService.audioStream', () => {
  let service: AdminReleasesService
  let prisma: PrismaMock
  let storage: DeepMockProxy<StorageService>
  const stream = Readable.from(['audio'])

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    storage = mockDeep<StorageService>()
    service = new AdminReleasesService(
      prisma,
      storage,
      mockDeep<ReleasePublishingService>(),
      mockDeep<ReleaseChangeReviewService>(),
      mockDeep<ReleaseChangesService>(),
    )
  })

  it('streams the master of a submitted track with its stored content type and range', async () => {
    prisma.artistTrackDraft.findFirst.mockResolvedValue({
      audioKey: 'masters/k1.wav',
      audioContentType: 'audio/wav',
    } as never)
    storage.getObjectStream.mockResolvedValue({
      stream,
      contentLength: 10,
      contentType: 'application/octet-stream',
      contentRange: 'bytes 0-9/100',
    })

    const result = await service.audioStream(RELEASE_ID, TRACK_ID, 'bytes=0-9')

    expect(result).toEqual({
      stream,
      contentLength: 10,
      contentType: 'audio/wav',
      contentRange: 'bytes 0-9/100',
    })
    expect(storage.getObjectStream).toHaveBeenCalledWith('masters/k1.wav', 'bytes=0-9')
    expect(prisma.artistTrackDraft.findFirst).toHaveBeenCalledWith({
      where: {
        id: TRACK_ID,
        releaseId: RELEASE_ID,
        deletedAt: null,
        release: { deletedAt: null, status: { not: 'DRAFT' } },
      },
      select: { audioKey: true, audioContentType: true },
    })
  })

  it('falls back to the storage content type when none was stored', async () => {
    prisma.artistTrackDraft.findFirst.mockResolvedValue({
      audioKey: 'masters/k1.wav',
      audioContentType: null,
    } as never)
    storage.getObjectStream.mockResolvedValue({ stream, contentType: 'audio/flac' })

    const result = await service.audioStream(RELEASE_ID, TRACK_ID)

    expect(result.contentType).toBe('audio/flac')
  })

  it('reports missing audio when the track is not found', async () => {
    prisma.artistTrackDraft.findFirst.mockResolvedValue(null)

    await expect(service.audioStream(RELEASE_ID, TRACK_ID)).rejects.toThrow(NotFoundException)
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it('reports missing audio when the track has no uploaded master', async () => {
    prisma.artistTrackDraft.findFirst.mockResolvedValue({
      audioKey: null,
      audioContentType: null,
    } as never)

    await expect(service.audioStream(RELEASE_ID, TRACK_ID)).rejects.toThrow(NotFoundException)
    expect(storage.getObjectStream).not.toHaveBeenCalled()
  })

  it('reports missing audio when storage no longer has the object', async () => {
    prisma.artistTrackDraft.findFirst.mockResolvedValue({
      audioKey: 'masters/gone.wav',
      audioContentType: 'audio/wav',
    } as never)
    storage.getObjectStream.mockRejectedValue(new Error('NoSuchKey'))

    await expect(service.audioStream(RELEASE_ID, TRACK_ID)).rejects.toThrow(NotFoundException)
  })
})
