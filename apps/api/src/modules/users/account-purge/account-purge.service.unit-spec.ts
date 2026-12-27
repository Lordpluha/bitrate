import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { NotificationsProducer } from '@modules/notifications'
import type { PlaybackSessionService } from '@modules/tracks/playback'
import { type PrismaMock, prismaMock, resetPrismaMock, untypedSpy } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { AccountPurgeService } from './account-purge.service'

const USER = '0199aee0-0000-7000-8000-000000000001'

describe('AccountPurgeService', () => {
  let prisma: PrismaMock
  const storage = mockDeep<StorageService>()
  const playback = mockDeep<PlaybackSessionService>()
  const notifications = mockDeep<NotificationsProducer>()
  let service: AccountPurgeService

  beforeEach(() => {
    resetPrismaMock()
    jest.clearAllMocks()
    prisma = prismaMock
    prisma.$transaction.mockImplementation(((run: (tx: PrismaMock) => unknown) =>
      run(prisma)) as never)
    prisma.user.findFirst.mockResolvedValue({ avatar: '/static/users/avatars/me.webp' } as never)
    prisma.user.updateMany.mockResolvedValue({ count: 1 })
    service = new AccountPurgeService(prisma, storage, playback, notifications)
  })

  it('deletes the account, keeps its acceptance records and ends playback', async () => {
    await expect(service.purge({ userId: USER })).resolves.toBe(true)

    expect(prisma.legalAcceptance.updateMany).toHaveBeenCalledWith({
      where: { userId: USER },
      data: { formerUserId: USER, accountDeletedAt: expect.any(Date) },
    })
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: USER } })
    expect(untypedSpy(notifications.userPurged)).toHaveBeenCalledWith(prisma, { userId: USER })
    expect(playback.revokeUser).toHaveBeenCalledWith(USER)
    expect(storage.deleteObject).toHaveBeenCalledTimes(1)
  })

  it('leaves an account alone that was restored after it was selected', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 0 })

    await expect(service.purge({ userId: USER })).resolves.toBe(false)
    expect(prisma.user.delete).not.toHaveBeenCalled()
    expect(notifications.userPurged).not.toHaveBeenCalled()
    expect(storage.deleteObject).not.toHaveBeenCalled()
  })

  it('never deletes a file it did not store', async () => {
    prisma.user.findFirst.mockResolvedValue({ avatar: 'https://example.com/a.png' } as never)

    await service.purge({ userId: USER })

    expect(storage.deleteObject).not.toHaveBeenCalled()
  })

  it('locks only the account that still matches the caller condition', async () => {
    const where = { deletedAt: { lt: new Date('2026-12-01T00:00:00.000Z') } }

    await service.purge({ userId: USER, where })

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { ...where, id: USER },
      select: { avatar: true },
    })
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { ...where, id: USER },
      data: { updatedAt: expect.any(Date) },
    })
  })

  it('does nothing for an account that is already gone', async () => {
    prisma.user.findFirst.mockResolvedValue(null)

    await expect(service.purge({ userId: USER })).resolves.toBe(false)
    expect(prisma.$transaction).not.toHaveBeenCalled()
    expect(playback.revokeUser).not.toHaveBeenCalled()
    expect(storage.deleteObject).not.toHaveBeenCalled()
  })
})
