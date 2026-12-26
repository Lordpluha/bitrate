import { MetricsService } from '@infra/observability/metrics.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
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
  const send = jest.fn<(name: string, payload: unknown, id: string) => Promise<void>>()
  let prisma: PrismaMock
  let metrics: MetricsService
  let relay: NotificationOutboxRelay

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    prisma = prismaMock
    send.mockReset().mockResolvedValue(undefined)
    metrics = new MetricsService()
    relay = new NotificationOutboxRelay(prisma, { send }, metrics)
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
    expect(send).toHaveBeenCalledWith('follow', event.payload, 'event-1')
    expect(prisma.notificationOutbox.deleteMany).toHaveBeenCalledWith({ where: { id: 'event-1' } })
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

    expect(send).toHaveBeenLastCalledWith('follow', event.payload, 'event-2')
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
