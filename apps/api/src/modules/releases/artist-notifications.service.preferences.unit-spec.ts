import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { ArtistNotificationCategory } from '@prisma/client'
import type { PrismaMock } from '@test/mocks'
import type { ArtistNotificationsService } from './artist-notifications.service'
import {
  ARTIST_ID,
  NOW,
  setUpNotifications,
  stopClock,
} from './artist-notifications.service.fixtures'

describe('ArtistNotificationsService read mark and preferences', () => {
  let prisma: PrismaMock
  let service: ArtistNotificationsService

  beforeEach(() => {
    ;({ prisma, service } = setUpNotifications())
  })

  afterEach(stopClock)

  it('stores now as the read mark and returns it', async () => {
    await expect(service.markSeen(ARTIST_ID)).resolves.toEqual({ seenAt: NOW })

    expect(prisma.artistNotificationState.upsert).toHaveBeenCalledWith({
      where: { artistId: ARTIST_ID },
      create: { artistId: ARTIST_ID, seenAt: NOW },
      update: { seenAt: NOW },
    })
  })

  it('reports no muted categories for an artist who never set preferences', async () => {
    prisma.artistNotificationPreference.findUnique.mockResolvedValue(null)

    await expect(service.preferences(ARTIST_ID)).resolves.toEqual({ mutedInApp: [] })
  })

  it("reads the artist's own muted categories", async () => {
    const mutedInApp = [ArtistNotificationCategory.TASKS]
    prisma.artistNotificationPreference.findUnique.mockResolvedValue({ mutedInApp } as never)

    await expect(service.preferences(ARTIST_ID)).resolves.toEqual({ mutedInApp })
    expect(prisma.artistNotificationPreference.findUnique).toHaveBeenCalledWith({
      where: { artistId: ARTIST_ID },
      select: { mutedInApp: true },
    })
  })

  it('replaces the muted categories with the given list and returns the stored one', async () => {
    const mutedInApp = [ArtistNotificationCategory.DELIVERY, ArtistNotificationCategory.REVIEW]
    prisma.artistNotificationPreference.upsert.mockResolvedValue({ mutedInApp } as never)

    await expect(service.updatePreferences(ARTIST_ID, { mutedInApp })).resolves.toEqual({
      mutedInApp,
    })
    expect(prisma.artistNotificationPreference.upsert).toHaveBeenCalledWith({
      where: { artistId: ARTIST_ID },
      create: { artistId: ARTIST_ID, mutedInApp },
      update: { mutedInApp },
      select: { mutedInApp: true },
    })
  })
})
