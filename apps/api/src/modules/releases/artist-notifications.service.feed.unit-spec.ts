import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import {
  ArtistNotificationCategory,
  DeliveryDestination,
  DeliveryState,
  ReleaseStatus,
} from '@prisma/client'
import type { PrismaMock } from '@test/mocks'
import type { ArtistNotificationsService } from './artist-notifications.service'
import {
  ARTIST_ID,
  artistState,
  at,
  HOUR,
  RELEASE,
  setUpNotifications,
  stopClock,
} from './artist-notifications.service.fixtures'

const release = (status: ReleaseStatus, updatedAt: Date, submittedAt: Date | null = null) => ({
  ...RELEASE,
  status,
  submittedAt,
  updatedAt,
})

const delivery = (state: DeliveryState, updatedAt: Date, releaseId = RELEASE.id) => ({
  releaseId,
  destination: DeliveryDestination.SPOTIFY,
  state,
  updatedAt,
  release: RELEASE,
})

describe('ArtistNotificationsService.list feed', () => {
  let prisma: PrismaMock
  let service: ArtistNotificationsService

  beforeEach(() => {
    ;({ prisma, service } = setUpNotifications())
  })

  afterEach(stopClock)

  const feedOf = async () => (await service.list(ARTIST_ID)).data
  const ids = async () => (await feedOf()).map((item) => item.id)

  it('turns each notifying release status into one notice', async () => {
    const updatedAt = at(-HOUR)
    prisma.release.findMany.mockResolvedValue([
      release(ReleaseStatus.REJECTED, updatedAt),
      release(ReleaseStatus.READY, updatedAt),
      release(ReleaseStatus.RELEASED, updatedAt),
      release(ReleaseStatus.PUBLISH_FAILED, updatedAt),
      release(ReleaseStatus.DRAFT, updatedAt),
    ] as never)

    const feed = await feedOf()

    expect(feed.map(({ id, kind, actionRequired }) => ({ id, kind, actionRequired }))).toEqual([
      { id: 'release-release-1-rejected', kind: 'CHANGES_REQUESTED', actionRequired: true },
      { id: 'release-release-1-approved', kind: 'RELEASE_APPROVED', actionRequired: false },
      { id: 'release-release-1-released', kind: 'RELEASE_RELEASED', actionRequired: false },
      { id: 'release-release-1-publish-failed', kind: 'PUBLISH_FAILED', actionRequired: false },
    ])
    expect(feed[0]).toMatchObject({ releaseId: RELEASE.id, releaseTitle: RELEASE.title })
  })

  it('dates a submitted release by its submission, falling back to the last update', async () => {
    prisma.release.findMany.mockResolvedValue([
      { ...release(ReleaseStatus.SUBMITTED, at(-HOUR), at(-3 * HOUR)), id: 'with-date' },
      { ...release(ReleaseStatus.SUBMITTED, at(-2 * HOUR)), id: 'without-date' },
    ] as never)

    const feed = await feedOf()

    expect(feed).toEqual([
      expect.objectContaining({
        id: 'release-without-date-submitted',
        kind: 'RELEASE_SUBMITTED',
        actionRequired: false,
        at: at(-2 * HOUR),
      }),
      expect.objectContaining({ id: 'release-with-date-submitted', at: at(-3 * HOUR) }),
    ])
  })

  it('asks the artist to act on a failed delivery but only informs about a live one', async () => {
    prisma.releaseDelivery.findMany.mockResolvedValue([
      delivery(DeliveryState.FAILED, at(-HOUR)),
      delivery(DeliveryState.LIVE, at(-2 * HOUR)),
    ] as never)

    expect(await feedOf()).toEqual([
      expect.objectContaining({
        id: 'delivery-release-1-SPOTIFY-FAILED',
        kind: 'DELIVERY_FAILED',
        actionRequired: true,
        destination: DeliveryDestination.SPOTIFY,
        releaseTitle: RELEASE.title,
        at: at(-HOUR),
      }),
      expect.objectContaining({
        id: 'delivery-release-1-SPOTIFY-LIVE',
        kind: 'DELIVERY_LIVE',
        actionRequired: false,
      }),
    ])
  })

  it('skips tasks without a deadline and counts one due exactly now as due soon', async () => {
    const task = { title: 'Clear the sample', createdAt: at(-5 * HOUR), release: RELEASE }
    prisma.releaseTask.findMany.mockResolvedValue([
      { ...task, id: 'no-deadline', dueAt: null },
      { ...task, id: 'due-now', dueAt: at(0) },
    ] as never)

    expect(await feedOf()).toEqual([
      expect.objectContaining({
        id: 'task-due-now-soon',
        kind: 'TASK_DUE_SOON',
        actionRequired: true,
        taskTitle: 'Clear the sample',
      }),
    ])
  })

  it('orders notices newest first', async () => {
    prisma.releaseDelivery.findMany.mockResolvedValue([
      delivery(DeliveryState.LIVE, at(-2 * HOUR), 'middle'),
      delivery(DeliveryState.LIVE, at(-HOUR), 'newest'),
      delivery(DeliveryState.LIVE, at(-3 * HOUR), 'oldest'),
    ] as never)

    expect(await ids()).toEqual([
      'delivery-newest-SPOTIFY-LIVE',
      'delivery-middle-SPOTIFY-LIVE',
      'delivery-oldest-SPOTIFY-LIVE',
    ])
  })

  it('keeps only the 30 newest notices', async () => {
    prisma.releaseDelivery.findMany.mockResolvedValue(
      Array.from({ length: 31 }, (_, index) =>
        delivery(DeliveryState.LIVE, at(-(index + 1) * HOUR), `release-${index}`),
      ) as never,
    )

    const feed = await ids()

    expect(feed).toHaveLength(30)
    expect(feed).not.toContain('delivery-release-30-SPOTIFY-LIVE')
  })

  it('drops notices of a muted category even when a query returns them', async () => {
    artistState(prisma, null, [ArtistNotificationCategory.REVIEW])
    prisma.release.findMany.mockResolvedValue([
      release(ReleaseStatus.REJECTED, at(-HOUR)),
      release(ReleaseStatus.RELEASED, at(-2 * HOUR)),
    ] as never)

    expect(await ids()).toEqual(['release-release-1-released'])
  })

  it('reads everything as unread before the first read mark', async () => {
    prisma.releaseDelivery.findMany.mockResolvedValue([
      delivery(DeliveryState.LIVE, at(-HOUR), 'a'),
      delivery(DeliveryState.LIVE, at(-2 * HOUR), 'b'),
    ] as never)

    const feed = await service.list(ARTIST_ID)

    expect(feed.unread).toBe(2)
    expect(feed.data.map((item) => item.unread)).toEqual([true, true])
  })

  it('reads only notices after the read mark as unread', async () => {
    const seenAt = at(-2 * HOUR)
    artistState(prisma, seenAt)
    prisma.releaseDelivery.findMany.mockResolvedValue([
      delivery(DeliveryState.LIVE, at(-HOUR), 'after'),
      delivery(DeliveryState.LIVE, seenAt, 'at-mark'),
      delivery(DeliveryState.LIVE, at(-3 * HOUR), 'before'),
    ] as never)

    const feed = await service.list(ARTIST_ID)

    expect(feed.unread).toBe(1)
    expect(feed.data.map((item) => item.unread)).toEqual([true, false, false])
  })
})
