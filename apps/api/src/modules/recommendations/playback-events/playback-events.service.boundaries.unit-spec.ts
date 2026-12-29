import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { RECOMMENDATION_ERRORS } from '../errors'
import type { RecordPlaybackEventDto } from './dtos/record-playback-event.dto'
import { PlaybackEventsService } from './playback-events.service'
import { OTHERS_JAM_PICK_WEIGHT } from './taste-weight'

const NOW = new Date('2026-11-19T12:00:00.000Z')
const USER = '0199aee0-0000-7000-8000-000000000001'

const event = (overrides: Partial<RecordPlaybackEventDto> = {}): RecordPlaybackEventDto => ({
  clientPlayId: '0199aee0-0000-7000-8000-000000000003',
  trackId: '0199aee0-0000-7000-8000-000000000002',
  startedAt: '2026-11-19T11:55:00.000Z',
  endedAt: '2026-11-19T11:58:00.000Z',
  listenedMs: 180_000,
  endReason: 'COMPLETED',
  source: 'PLAYLIST',
  ...overrides,
})

const OUT_OF_RANGE = new BadRequestException(RECOMMENDATION_ERRORS.EVENT_OUT_OF_RANGE)

describe('PlaybackEventsService.record time window and Jam weight', () => {
  let prisma: PrismaMock
  let service: PlaybackEventsService

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    service = new PlaybackEventsService(prisma)
    prisma.userSettings.findUnique.mockResolvedValue(null)
    prisma.track.findFirst.mockResolvedValue({ duration: 200 } as never)
    prisma.playbackEvent.createMany.mockResolvedValue({ count: 1 })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const storedWeight = () => {
    const data = prisma.playbackEvent.createMany.mock.calls[0]?.[0]?.data
    return (Array.isArray(data) ? data[0] : data)?.tasteWeight
  }

  it('accepts a play that ends exactly at the clock-skew limit', async () => {
    await expect(
      service.record(USER, event({ endedAt: '2026-11-19T12:05:00.000Z' })),
    ).resolves.toEqual({ recorded: true })
  })

  it('rejects a play that ends a millisecond past the clock-skew limit', async () => {
    await expect(
      service.record(USER, event({ endedAt: '2026-11-19T12:05:00.001Z' })),
    ).rejects.toEqual(OUT_OF_RANGE)
  })

  it('accepts a play reported exactly a week late', async () => {
    await expect(
      service.record(
        USER,
        event({ startedAt: '2026-11-12T12:00:00.000Z', endedAt: '2026-11-12T12:03:00.000Z' }),
      ),
    ).resolves.toEqual({ recorded: true })
  })

  it('accepts a play reported days later from an offline queue', async () => {
    await expect(
      service.record(
        USER,
        event({ startedAt: '2026-11-16T09:00:00.000Z', endedAt: '2026-11-16T09:03:00.000Z' }),
      ),
    ).resolves.toEqual({ recorded: true })
  })

  it('rejects a play that started a millisecond more than a week ago', async () => {
    await expect(
      service.record(
        USER,
        event({ startedAt: '2026-11-12T11:59:59.999Z', endedAt: '2026-11-12T12:03:00.000Z' }),
      ),
    ).rejects.toEqual(OUT_OF_RANGE)
  })

  it('treats a Jam play without a queuer as the listener’s own pick', async () => {
    await service.record(USER, event({ source: 'JAM', queuedByListener: undefined }))

    expect(storedWeight()).toBe(1)
  })

  it('counts a Jam play the listener queued fully', async () => {
    await service.record(USER, event({ source: 'JAM', queuedByListener: true }))

    expect(storedWeight()).toBe(1)
  })

  it('down-weights a Jam play someone else queued', async () => {
    await service.record(USER, event({ source: 'JAM', queuedByListener: false }))

    expect(storedWeight()).toBe(OTHERS_JAM_PICK_WEIGHT)
  })
})
