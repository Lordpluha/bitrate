import type { PrismaService } from '@infra/prisma/prisma.service'
import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'

import { AdminTrackAudioService } from './admin-track-audio.service'
import { TrackAudioNotAvailableException } from './errors'

describe('AdminTrackAudioService rendition lookup', () => {
  let prisma: DeepMockProxy<PrismaService>
  let service: AdminTrackAudioService

  const trackId = '00000000-0000-0000-0000-000000000001'
  const file320 = { url: 'tracks/x/cmaf/320.m4a', size: 2_101_902, bitrate: 320 }

  beforeEach(() => {
    prisma = mockDeep<PrismaService>()
    service = new AdminTrackAudioService(prisma, mockDeep<StorageService>())
    prisma.track.findFirst.mockResolvedValue({ processingStatus: 'READY' } as never)
  })

  it('looks the track up by id, reading only its processing status', async () => {
    prisma.trackFile.findFirst.mockResolvedValue(file320 as never)

    await service.head(trackId)

    expect(prisma.track.findFirst).toHaveBeenCalledWith({
      where: { id: trackId },
      select: { processingStatus: true },
    })
  })

  it('reads the url, size and bitrate of the rendition', async () => {
    prisma.trackFile.findFirst.mockResolvedValue(file320 as never)

    await service.head(trackId)

    expect(prisma.trackFile.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ select: { url: true, size: true, bitrate: true } }),
    )
  })

  it('does not constrain the bitrate when none is requested', async () => {
    prisma.trackFile.findFirst.mockResolvedValue(file320 as never)

    await service.head(trackId)

    const where = prisma.trackFile.findFirst.mock.calls[0]?.[0]?.where
    expect(where).not.toHaveProperty('bitrate')
  })

  it('reports audio not available when the rendition has no recorded size', async () => {
    prisma.trackFile.findFirst.mockResolvedValue({ ...file320, size: null } as never)

    await expect(service.head(trackId)).rejects.toThrow(TrackAudioNotAvailableException)
  })
})
