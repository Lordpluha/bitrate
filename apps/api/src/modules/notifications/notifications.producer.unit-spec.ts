import { beforeEach, describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import { NotificationsProducer } from './notifications.producer'

describe('NotificationsProducer', () => {
  const producer = new NotificationsProducer()
  let tx: DeepMockProxy<Prisma.TransactionClient>

  beforeEach(() => {
    tx = mockDeep<Prisma.TransactionClient>()
  })

  it.each([
    ['follow', { followerId: 'a', followingId: 'b' }, 'followed'],
    ['friend-request', { requestId: 'r' }, 'friendRequested'],
    ['friend-accepted', { accepterId: 'a', requesterId: 'b' }, 'friendAccepted'],
    ['new-release', { trackId: 't' }, 'trackPublished'],
    ['release-published', { albumId: 'l' }, 'releasePublished'],
    ['user-purged', { userId: 'u' }, 'userPurged'],
  ] as const)('stores a %s event in the transaction it is given', async (name, payload, method) => {
    await producer[method](tx, payload as never)

    expect(tx.notificationOutbox.create).toHaveBeenCalledWith({ data: { name, payload } })
  })
})
