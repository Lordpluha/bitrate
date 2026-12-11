import type { ChannelStream, RealtimeHub } from '@infra/realtime'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { Request, Response } from 'express'
import { NotificationStreamService } from './notification-stream.service'

jest.mock('@infra/realtime/sse/serve-channel-stream', () => ({
  serveChannelStream: jest.fn(async () => undefined),
}))

const { serveChannelStream } = jest.requireMock<{
  serveChannelStream: jest.Mock<(...args: unknown[]) => Promise<void>>
}>('@infra/realtime/sse/serve-channel-stream')

describe('NotificationStreamService', () => {
  let prisma: PrismaMock
  let stream: ChannelStream

  beforeEach(async () => {
    resetPrismaMock()
    prisma = prismaMock
    serveChannelStream.mockClear()
    prisma.notification.count.mockResolvedValue(3)
    const service = new NotificationStreamService(prisma, {} as RealtimeHub)
    await service.serve('u1', {} as Request, {} as Response)
    stream = serveChannelStream.mock.calls[0]?.[3] as ChannelStream
  })

  it("follows the listener's own channel", () => {
    expect(stream.channel).toBe('realtime:user:u1:notifications')
  })

  it("opens with the listener's unread count", async () => {
    await expect(stream.open()).resolves.toBe('event: ready\ndata: {"unreadCount":3}\n\n')
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: 'u1', readAt: null },
    })
  })

  it('sends a new row with the fresh unread count', async () => {
    const notification = { id: 'n1', userId: 'u1', type: 'FOLLOW' }

    const frame = await stream.frame({ type: 'notification', notification })

    expect(frame).toBe(
      `event: notification\ndata: ${JSON.stringify({ notification, unreadCount: 3 })}\n\n`,
    )
  })

  it('sends only the count when rows were read elsewhere', async () => {
    await expect(stream.frame({ type: 'unread' })).resolves.toBe(
      'event: unread\ndata: {"unreadCount":3}\n\n',
    )
  })

  it('ignores a message it does not understand', async () => {
    await expect(stream.frame({ type: 'other' })).resolves.toBeUndefined()
    expect(prisma.notification.count).not.toHaveBeenCalled()
  })
})
