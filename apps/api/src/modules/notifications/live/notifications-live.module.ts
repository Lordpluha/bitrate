import { PrismaModule } from '@infra/prisma/prisma.module'
import { RealtimeModule } from '@infra/realtime'
import { Module } from '@nestjs/common'
import { AnnounceUnreadChangeInterceptor } from './announce-unread-change.interceptor'
import { NotificationLivePublisher } from './notification-live.publisher'
import { NotificationStreamService } from './notification-stream.service'

/** Live delivery of listener notifications: publishing rows and serving the SSE stream. */
@Module({
  imports: [PrismaModule, RealtimeModule],
  providers: [
    NotificationLivePublisher,
    NotificationStreamService,
    AnnounceUnreadChangeInterceptor,
  ],
  exports: [NotificationLivePublisher, NotificationStreamService, AnnounceUnreadChangeInterceptor],
})
export class NotificationsLiveModule {}
