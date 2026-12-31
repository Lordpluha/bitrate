import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { MeService } from './me.service'

const USER_ID = 'user-1'
const DEVICE_ID = '00000000-0000-0000-0000-000000000001'

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Prisma failed', { code, clientVersion: 'test' })

describe('MeService device upsert', () => {
  let prisma: PrismaMock
  let service: MeService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new MeService(prisma)
  })

  it('creates an inactive device without a transaction or deactivation', async () => {
    const created = { id: 'device-new' }
    prisma.playerDevice.create.mockResolvedValue(created as never)

    await expect(
      service.upsertDevice(USER_ID, { name: 'Phone', type: 'mobile', isActive: false }),
    ).resolves.toBe(created)
    expect(prisma.playerDevice.findFirst).not.toHaveBeenCalled()
    expect(prisma.$transaction).not.toHaveBeenCalled()
    expect(prisma.playerDevice.updateMany).not.toHaveBeenCalled()
    expect(prisma.playerDevice.update).not.toHaveBeenCalled()
    expect(prisma.playerDevice.create).toHaveBeenCalledWith({
      data: { userId: USER_ID, name: 'Phone', type: 'mobile', isActive: false },
    })
  })

  it('updates an owned inactive device and marks it as seen', async () => {
    const updated = { id: DEVICE_ID, name: 'Laptop' }
    prisma.playerDevice.findFirst.mockResolvedValue({ id: DEVICE_ID } as never)
    prisma.playerDevice.update.mockResolvedValue(updated as never)

    await expect(
      service.upsertDevice(USER_ID, { id: DEVICE_ID, name: 'Laptop', type: 'desktop' }),
    ).resolves.toBe(updated)
    expect(prisma.playerDevice.findFirst).toHaveBeenCalledWith({
      where: { id: DEVICE_ID, userId: USER_ID },
    })
    expect(prisma.playerDevice.create).not.toHaveBeenCalled()
    expect(prisma.playerDevice.updateMany).not.toHaveBeenCalled()
    expect(prisma.playerDevice.update).toHaveBeenCalledWith({
      where: { id: DEVICE_ID },
      data: { name: 'Laptop', type: 'desktop', isActive: undefined, lastSeenAt: expect.any(Date) },
    })
  })

  describe('activation', () => {
    const activate = () =>
      service.upsertDevice(USER_ID, { name: 'Browser', type: 'web', isActive: true })

    it('retries a write conflict and returns the device of the successful attempt', async () => {
      const created = { id: 'device-new', isActive: true }
      prisma.$transaction
        .mockRejectedValueOnce(prismaError('P2034') as never)
        .mockResolvedValueOnce(created as never)

      await expect(activate()).resolves.toBe(created)
      expect(prisma.$transaction).toHaveBeenCalledTimes(2)
    })

    it('creates the new device as active inside the transaction', async () => {
      prisma.$transaction.mockImplementation(async (callback: unknown) =>
        (callback as (tx: PrismaMock) => Promise<unknown>)(prisma),
      )
      prisma.playerDevice.create.mockResolvedValue({ id: 'device-new' } as never)

      await activate()

      expect(prisma.playerDevice.updateMany).toHaveBeenCalledWith({
        where: { userId: USER_ID },
        data: { isActive: false },
      })
      expect(prisma.playerDevice.create).toHaveBeenCalledWith({
        data: { userId: USER_ID, name: 'Browser', type: 'web', isActive: true },
      })
    })

    it('does not retry errors other than Prisma conflicts', async () => {
      const failure = new Error('database down')
      prisma.$transaction.mockRejectedValue(failure as never)

      await expect(activate()).rejects.toBe(failure)
      expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    })

    it('rethrows the last write conflict after exhausting retries', async () => {
      const conflict = prismaError('P2034')
      prisma.$transaction.mockRejectedValue(conflict as never)

      await expect(activate()).rejects.toBe(conflict)
      expect(prisma.$transaction).toHaveBeenCalledTimes(3)
    })

    it('maps an exhausted unique-constraint race to a conflict', async () => {
      prisma.$transaction.mockRejectedValue(prismaError('P2002') as never)

      await expect(activate()).rejects.toThrow(ConflictException)
    })
  })
})
