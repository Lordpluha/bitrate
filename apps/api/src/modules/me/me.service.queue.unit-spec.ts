import { beforeEach, describe, expect, it } from '@jest/globals'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import { BadRequestException, NotFoundException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { MeService } from './me.service'

const USER_ID = 'user-1'
const TRACK_A = '00000000-0000-0000-0000-00000000000a'
const TRACK_B = '00000000-0000-0000-0000-00000000000b'

describe('MeService queue and devices', () => {
  let prisma: PrismaMock
  let service: MeService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    service = new MeService(prisma)
    prisma.playerState.upsert.mockResolvedValue({ id: 'state-1', userId: USER_ID } as never)
  })

  it('replaces the queue atomically, keeping duplicates in their positions', async () => {
    const removal = { op: 'delete' }
    const insertion = { op: 'create' }
    const player = { id: 'state-1', queue: [] }
    prisma.track.count.mockResolvedValue(2)
    prisma.playerQueueItem.deleteMany.mockReturnValue(removal as never)
    prisma.playerQueueItem.createMany.mockReturnValue(insertion as never)
    prisma.playerState.findUnique.mockResolvedValue(player as never)

    const result = await service.replaceQueue(USER_ID, { trackIds: [TRACK_A, TRACK_B, TRACK_A] })

    expect(result).toBe(player)
    expect(prisma.playerState.upsert).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      create: { userId: USER_ID },
      update: {},
    })
    expect(prisma.track.count).toHaveBeenCalledWith({
      where: { id: { in: [TRACK_A, TRACK_B] }, ...PUBLIC_TRACK_WHERE },
    })
    expect(prisma.$transaction).toHaveBeenCalledWith([removal, insertion])
    expect(prisma.playerQueueItem.deleteMany).toHaveBeenCalledWith({
      where: { playerStateId: 'state-1' },
    })
    expect(prisma.playerQueueItem.createMany).toHaveBeenCalledWith({
      data: [
        { playerStateId: 'state-1', trackId: TRACK_A, position: 0 },
        { playerStateId: 'state-1', trackId: TRACK_B, position: 1 },
        { playerStateId: 'state-1', trackId: TRACK_A, position: 2 },
      ],
    })
    expect(prisma.playerState.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER_ID } }),
    )
  })

  it('rejects a queue with unavailable tracks and leaves the old queue', async () => {
    prisma.track.count.mockResolvedValue(1)

    await expect(service.replaceQueue(USER_ID, { trackIds: [TRACK_A, TRACK_B] })).rejects.toThrow(
      BadRequestException,
    )
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('lists the user devices, active and recently seen first', async () => {
    const devices = [{ id: 'device-1' }]
    prisma.playerDevice.findMany.mockResolvedValue(devices as never)

    await expect(service.getDevices(USER_ID)).resolves.toBe(devices)
    expect(prisma.playerDevice.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: [{ isActive: 'desc' }, { lastSeenAt: 'desc' }],
    })
  })

  it('removes only a device owned by the user', async () => {
    prisma.playerDevice.deleteMany.mockResolvedValue({ count: 1 })

    await expect(service.removeDevice(USER_ID, 'device-1')).resolves.toBeUndefined()
    expect(prisma.playerDevice.deleteMany).toHaveBeenCalledWith({
      where: { id: 'device-1', userId: USER_ID },
    })
  })

  it('reports a missing device on removal', async () => {
    prisma.playerDevice.deleteMany.mockResolvedValue({ count: 0 })

    await expect(service.removeDevice(USER_ID, 'device-1')).rejects.toThrow(NotFoundException)
  })
})
