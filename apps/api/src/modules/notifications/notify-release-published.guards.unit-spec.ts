import { beforeEach, describe, expect, it } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { NotificationsService } from './notifications.service'

const LIVE = new Date('2026-12-10T18:00:00Z')
const album = {
  id: 'al1',
  title: 'Afterglow',
  publishedAt: LIVE,
  artist: { id: 'ar1', username: 'Mira Sol' },
  tracks: [{ track: { id: 't1', title: 'Night Signal' } }],
}

describe('NotificationsService.notifyReleasePublished guards', () => {
  let service: NotificationsService
  let prisma: PrismaMock

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new NotificationsService(prisma)
    prisma.album.findFirst.mockResolvedValue(album as never)
    prisma.userFollowedArtist.findMany.mockResolvedValue([{ userId: 'u1' }] as never)
    prisma.notification.findMany.mockResolvedValue([])
    prisma.promotionPlan.findFirst.mockResolvedValue(null)
  })

  it('reads the live album with its artist and first playable track', async () => {
    await service.notifyReleasePublished({ albumId: 'al1' })

    expect(prisma.album.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'al1',
        deletedAt: null,
        publishedAt: { not: null },
        artist: { deletedAt: null },
      },
      select: {
        id: true,
        title: true,
        publishedAt: true,
        artist: { select: { id: true, username: true } },
        tracks: {
          where: {
            track: { processingStatus: 'READY', publishedAt: { not: null }, deletedAt: null },
          },
          orderBy: [{ discNumber: 'asc' }, { trackNumber: 'asc' }],
          take: 1,
          select: { track: { select: { id: true, title: true } } },
        },
      },
    })
    expect(prisma.notification.findMany).toHaveBeenCalledWith({
      where: {
        type: 'NEW_RELEASE',
        userId: { in: ['u1'] },
        payload: { path: ['albumId'], equals: 'al1' },
      },
      select: { userId: true },
    })
  })

  it('does nothing for an album that is missing or not public', async () => {
    prisma.album.findFirst.mockResolvedValue(null)

    await expect(service.notifyReleasePublished({ albumId: 'al1' })).resolves.toBeUndefined()

    expect(prisma.notification.createMany).not.toHaveBeenCalled()
  })

  it('does nothing for an album without a playable track', async () => {
    prisma.album.findFirst.mockResolvedValue({ ...album, tracks: [] } as never)

    await expect(service.notifyReleasePublished({ albumId: 'al1' })).resolves.toBeUndefined()

    expect(prisma.notification.createMany).not.toHaveBeenCalled()
  })

  it('does nothing for an album that has no publish date', async () => {
    prisma.album.findFirst.mockResolvedValue({ ...album, publishedAt: null } as never)

    await service.notifyReleasePublished({ albumId: 'al1' })

    expect(prisma.notification.createMany).not.toHaveBeenCalled()
  })
})
