import { MetricsService } from '@infra/observability/metrics.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import type { NotificationEventsSender } from './notification-events.sender'
import { NotificationOutboxRelay } from './notification-outbox-relay.service'

const NOW = new Date('2026-12-26T12:00:00.000Z')

const event = {
  id: 'event-1',
  name: 'follow',
  payload: { followerId: 'a', followingId: 'b' },
  availableAt: new Date('2026-12-26T11:59:59.000Z'),
  createdAt: new Date('2026-12-26T11:58:00.000Z'),
  attempts: 0,
}

describe('NotificationOutboxRelay', () => {
  const sender = mockDeep<NotificationEventsSender>()
  const { send } = sender
  let prisma: PrismaMock
  let metrics: MetricsService
  let relay: NotificationOutboxRelay

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    send.mockReset().mockResolvedValue(undefined)
    metrics = new MetricsService()
    relay = new NotificationOutboxRelay(prisma, sender, metrics)
    prisma.notificationOutbox.findFirst.mockResolvedValueOnce(event as never)
    prisma.notificationOutbox.updateMany.mockResolvedValue({ count: 1 })
  })

  afterEach(async () => {
    await relay.onModuleDestroy()
    jest.useRealTimers()
  })

  const settle = () => jest.advanceTimersByTimeAsync(0)

  it('sends a waiting event and removes it', async () => {
    relay.onApplicationBootstrap()
    await settle()

    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith('follow', event.payload)
    expect(prisma.notificationOutbox.deleteMany).toHaveBeenCalledWith({ where: { id: 'event-1' } })
    expect(prisma.notificationOutbox.findFirst).toHaveBeenCalledWith({
      where: { availableAt: { lte: NOW } },
      orderBy: { availableAt: 'asc' },
    })
  })

  it('sends everything that is due without waiting in between', async () => {
    prisma.notificationOutbox.findFirst.mockResolvedValueOnce({ ...event, id: 'event-2' } as never)
    relay.onApplicationBootstrap()
    await settle()

    expect(send).toHaveBeenCalledTimes(2)
    expect(prisma.notificationOutbox.deleteMany).toHaveBeenLastCalledWith({
      where: { id: 'event-2' },
    })
  })

  it('never waits longer than five minutes between attempts', async () => {
    prisma.notificationOutbox.findFirst
      .mockReset()
      .mockResolvedValueOnce({ ...event, attempts: 9 } as never)
    relay.onApplicationBootstrap()
    await settle()

    expect(prisma.notificationOutbox.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { attempts: { increment: 1 }, availableAt: new Date('2026-12-26T12:05:00.000Z') },
      }),
    )
  })

  it('looks for events once a second', async () => {
    relay.onApplicationBootstrap()
    await settle()
    prisma.notificationOutbox.findFirst.mockResolvedValueOnce({ ...event, id: 'event-2' } as never)
    await jest.advanceTimersByTimeAsync(999)
    expect(send).toHaveBeenCalledTimes(1)
    await jest.advanceTimersByTimeAsync(1)
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('finishes the event it is sending on shutdown and starts no other', async () => {
    let finish: () => void = () => undefined
    send.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    prisma.notificationOutbox.findFirst.mockResolvedValue({ ...event, id: 'event-2' } as never)
    relay.onApplicationBootstrap()
    await settle()
    let stopped = false
    const stopping = relay.onModuleDestroy().then(() => {
      stopped = true
    })
    await settle()
    expect(stopped).toBe(false)
    finish()
    await stopping
    await jest.advanceTimersByTimeAsync(5_000)

    expect(send).toHaveBeenCalledTimes(1)
    expect(prisma.notificationOutbox.deleteMany).toHaveBeenCalledWith({ where: { id: 'event-1' } })
  })

  it('stops looking after shutdown', async () => {
    relay.onApplicationBootstrap()
    await settle()
    await relay.onModuleDestroy()
    prisma.notificationOutbox.findFirst.mockResolvedValue(event as never)
    await jest.advanceTimersByTimeAsync(5_000)

    expect(send).toHaveBeenCalledTimes(1)
  })

  it('survives a database outage', async () => {
    prisma.notificationOutbox.findFirst.mockReset().mockRejectedValue(new Error('database down'))
    relay.onApplicationBootstrap()
    await settle()
    prisma.notificationOutbox.findFirst.mockReset().mockResolvedValueOnce(event as never)
    await jest.advanceTimersByTimeAsync(1_000)

    expect(send).toHaveBeenCalledTimes(1)
  })

  it('reports zero once nothing is waiting', async () => {
    metrics.setNotificationOutboxAge(5_000)
    relay.onApplicationBootstrap()
    await settle()

    expect(await metrics.render()).toContain('bitrate_api_notification_outbox_oldest_seconds 0')
    expect(prisma.notificationOutbox.findFirst).toHaveBeenLastCalledWith({
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    })
  })

  it('keeps an event that could not be sent and puts it off, longer after each attempt', async () => {
    send.mockRejectedValue(new Error('broker down'))
    prisma.notificationOutbox.findFirst
      .mockReset()
      .mockResolvedValueOnce({ ...event, attempts: 2 } as never)
    relay.onApplicationBootstrap()
    await settle()

    expect(prisma.notificationOutbox.deleteMany).not.toHaveBeenCalled()
    expect(prisma.notificationOutbox.updateMany).toHaveBeenCalledWith({
      where: { id: 'event-1', availableAt: event.availableAt },
      data: { attempts: { increment: 1 }, availableAt: new Date('2026-12-26T12:02:00.000Z') },
    })
  })

  it('goes on with the next event after a failure', async () => {
    send.mockRejectedValueOnce(new Error('broker down'))
    relay.onApplicationBootstrap()
    await settle()
    prisma.notificationOutbox.findFirst.mockResolvedValueOnce({ ...event, id: 'event-2' } as never)
    await jest.advanceTimersByTimeAsync(1_000)

    expect(prisma.notificationOutbox.deleteMany).toHaveBeenLastCalledWith({
      where: { id: 'event-2' },
    })
  })

  it('leaves an event another replica took', async () => {
    prisma.notificationOutbox.updateMany.mockResolvedValue({ count: 0 })
    relay.onApplicationBootstrap()
    await settle()

    expect(send).not.toHaveBeenCalled()
  })

  it('reports how long the oldest event has been waiting', async () => {
    send.mockRejectedValue(new Error('broker down'))
    prisma.notificationOutbox.findFirst.mockResolvedValueOnce(event as never)
    relay.onApplicationBootstrap()
    await settle()

    expect(await metrics.render()).toContain('bitrate_api_notification_outbox_oldest_seconds 120')
  })
})
