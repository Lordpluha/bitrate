import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import {
  DeliveryState,
  ReleaseChangeStatus,
  ReleaseStatus,
  ReleaseTaskStatus,
} from '@prisma/client'
import type { PrismaMock } from '@test/mocks'
import type { ArtistNotificationsService } from './artist-notifications.service'
import {
  ARTIST_ID,
  at,
  DAY,
  HOUR,
  NOW,
  setUpNotifications,
  stopClock,
} from './artist-notifications.service.fixtures'

const OWNED = { ownerArtistId: ARTIST_ID, deletedAt: null }
const RELEASE_REF = { select: { id: true, title: true } }
const SINCE = at(-30 * DAY)

describe('ArtistNotificationsService.list queries', () => {
  let prisma: PrismaMock
  let service: ArtistNotificationsService

  beforeEach(() => {
    ;({ prisma, service } = setUpNotifications())
  })

  afterEach(stopClock)

  it('loads the live artist with its read mark and muted categories', async () => {
    await service.list(ARTIST_ID)

    expect(prisma.artist.findFirst).toHaveBeenCalledWith({
      where: { id: ARTIST_ID, deletedAt: null },
      select: {
        notificationState: { select: { seenAt: true } },
        notificationPreference: { select: { mutedInApp: true } },
      },
    })
  })

  it('rejects an unknown or deleted artist without querying notifications', async () => {
    prisma.artist.findFirst.mockResolvedValue(null)

    await expect(service.list(ARTIST_ID)).rejects.toBeInstanceOf(NotFoundException)
    expect(prisma.release.findMany).not.toHaveBeenCalled()
    expect(prisma.releaseTask.findMany).not.toHaveBeenCalled()
  })

  it('asks for open owned tasks due within 48 hours, soonest first', async () => {
    await service.list(ARTIST_ID)

    expect(prisma.releaseTask.findMany).toHaveBeenCalledWith({
      where: {
        release: OWNED,
        status: { not: ReleaseTaskStatus.DONE },
        dueAt: { not: null, lt: at(48 * HOUR) },
      },
      orderBy: { dueAt: 'asc' },
      take: 30,
      select: { id: true, title: true, dueAt: true, createdAt: true, release: RELEASE_REF },
    })
  })

  it('asks for owned release status changes from the last 30 days, newest first', async () => {
    await service.list(ARTIST_ID)

    expect(prisma.release.findMany).toHaveBeenCalledWith({
      where: {
        ...OWNED,
        OR: [
          { status: ReleaseStatus.REJECTED },
          {
            status: { in: [ReleaseStatus.SUBMITTED, ReleaseStatus.READY] },
            updatedAt: { gte: SINCE },
          },
          { status: ReleaseStatus.RELEASED, updatedAt: { gte: SINCE } },
          { status: ReleaseStatus.PUBLISH_FAILED },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      select: { id: true, title: true, status: true, submittedAt: true, updatedAt: true },
    })
  })

  it('asks for change requests decided in the last 30 days, newest first', async () => {
    await service.list(ARTIST_ID)

    expect(prisma.releaseChangeRequest.findMany).toHaveBeenCalledWith({
      where: {
        release: OWNED,
        closedAt: { gte: SINCE },
        changes: {
          some: { status: { in: [ReleaseChangeStatus.APPROVED, ReleaseChangeStatus.REJECTED] } },
        },
      },
      orderBy: { closedAt: 'desc' },
      take: 30,
      select: {
        id: true,
        closedAt: true,
        release: RELEASE_REF,
        changes: { select: { status: true } },
      },
    })
  })

  it('asks for failed deliveries and ones that went live in the last 30 days', async () => {
    await service.list(ARTIST_ID)

    expect(prisma.releaseDelivery.findMany).toHaveBeenCalledWith({
      where: {
        release: OWNED,
        OR: [
          { state: DeliveryState.FAILED },
          { state: DeliveryState.LIVE, updatedAt: { gte: SINCE } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      select: {
        releaseId: true,
        destination: true,
        state: true,
        updatedAt: true,
        release: RELEASE_REF,
      },
    })
  })

  it('reports the stored read mark back with the feed', async () => {
    const seenAt = new Date(NOW.getTime() - HOUR)
    prisma.artist.findFirst.mockResolvedValue({
      notificationState: { seenAt },
      notificationPreference: null,
    } as never)

    await expect(service.list(ARTIST_ID)).resolves.toEqual({ data: [], unread: 0, seenAt })
  })
})
