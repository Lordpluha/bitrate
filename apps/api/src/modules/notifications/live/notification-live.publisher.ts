// biome-ignore lint/style/useImportType: Nest needs this class in emitted constructor metadata.
import { REALTIME_CHANNELS, RealtimePublisher } from '@infra/realtime'
import { Injectable } from '@nestjs/common'
import type { Notification } from '@prisma/client'
import type { LiveNotificationMessage } from './live-notification.message'

/** Tells listeners' open streams about new rows and unread-count changes. Never throws. */
@Injectable()
export class NotificationLivePublisher {
  constructor(private readonly realtime: RealtimePublisher) {}

  async created(rows: readonly Notification[]): Promise<void> {
    await Promise.all(
      rows.map((notification) =>
        this.send(notification.userId, { type: 'notification', notification }),
      ),
    )
  }

  async unreadChanged(userId: string): Promise<void> {
    await this.send(userId, { type: 'unread' })
  }

  private send(userId: string, message: LiveNotificationMessage) {
    return this.realtime.publish(REALTIME_CHANNELS.userNotifications(userId), message)
  }
}
