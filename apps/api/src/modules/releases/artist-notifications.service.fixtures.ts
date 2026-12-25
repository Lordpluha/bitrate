import { jest } from '@jest/globals'
import type { ArtistNotificationCategory } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { ArtistNotificationsService } from './artist-notifications.service'

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR
/** Fixed "now" for every notification spec, so windows and unread marks are exact. */
export const NOW = new Date('2026-06-15T12:00:00.000Z')
export const ARTIST_ID = 'artist-1'
export const RELEASE = { id: 'release-1', title: 'Night Signals' }

export const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs)

export interface NotificationsHarness {
  prisma: PrismaMock
  service: ArtistNotificationsService
}

/** Fresh service over an empty prisma mock with a frozen clock; pair with `stopClock`. */
export function setUpNotifications(): NotificationsHarness {
  jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask'] })
  resetPrismaMock()
  const prisma = prismaMock
  prisma.artist.findFirst.mockResolvedValue({
    notificationState: null,
    notificationPreference: null,
  } as never)
  prisma.releaseTask.findMany.mockResolvedValue([])
  prisma.release.findMany.mockResolvedValue([])
  prisma.releaseDelivery.findMany.mockResolvedValue([])
  prisma.releaseChangeRequest.findMany.mockResolvedValue([])
  return { prisma, service: new ArtistNotificationsService(prisma) }
}

export function stopClock() {
  jest.useRealTimers()
}

/** Stores the artist's read mark and muted categories. */
export function artistState(
  prisma: PrismaMock,
  seenAt: Date | null,
  mutedInApp: ArtistNotificationCategory[] = [],
) {
  prisma.artist.findFirst.mockResolvedValue({
    notificationState: seenAt ? { seenAt } : null,
    notificationPreference: { mutedInApp },
  } as never)
}
