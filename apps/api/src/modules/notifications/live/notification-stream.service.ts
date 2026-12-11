import { PrismaService } from '@infra/prisma/prisma.service'
import { REALTIME_CHANNELS, RealtimeHub, serveChannelStream, sseFrame } from '@infra/realtime'
import { Injectable } from '@nestjs/common'
import type { Request, Response } from 'express'
import { parseLiveNotificationMessage } from './live-notification.message'

/**
 * A listener's live notifications as Server-Sent Events:
 * `ready` `{ unreadCount }` on connect, `notification` `{ notification, unreadCount }` for each
 * new row and `unread` `{ unreadCount }` when rows are read elsewhere.
 */
@Injectable()
export class NotificationStreamService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hub: RealtimeHub,
  ) {}

  serve(userId: string, req: Request, res: Response): Promise<void> {
    return serveChannelStream(this.hub, req, res, {
      channel: REALTIME_CHANNELS.userNotifications(userId),
      open: async () => sseFrame('ready', { unreadCount: await this.unreadCount(userId) }),
      frame: (message) => this.frame(userId, message),
    })
  }

  private async frame(userId: string, message: unknown): Promise<string | undefined> {
    const parsed = parseLiveNotificationMessage(message)
    if (!parsed.success) return undefined
    const unreadCount = await this.unreadCount(userId)
    if (parsed.data.type === 'unread') return sseFrame('unread', { unreadCount })
    return sseFrame('notification', { notification: parsed.data.notification, unreadCount })
  }

  private unreadCount(userId: string) {
    return this.prisma.notification.count({ where: { userId, readAt: null } })
  }
}
