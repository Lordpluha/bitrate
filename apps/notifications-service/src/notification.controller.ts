import {
  NOTIFICATION_EVENTS,
  type NotificationEvent,
  notificationEventSchemas as schemas,
} from '@bitrate/notification-contracts'
import { Controller, StandardSchemaValidationPipe, UseInterceptors, UsePipes } from '@nestjs/common'
import { EventPattern, Payload, RpcException } from '@nestjs/microservices'
import { NotificationService } from './notification.service.js'
import { RmqAckInterceptor } from './rmq-ack.interceptor.js'

/** Hands the API's events to the service: validated first, acknowledged once handled. */
@Controller()
@UsePipes(
  new StandardSchemaValidationPipe({ exceptionFactory: (issues) => new RpcException([...issues]) }),
)
@UseInterceptors(RmqAckInterceptor)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @EventPattern(NOTIFICATION_EVENTS.USER_FOLLOWED)
  async onUserFollowed(
    @Payload({ schema: schemas['user.followed'] }) event: NotificationEvent<'user.followed'>,
  ) {
    await this.notificationService.notifyFollow(event)
  }

  @EventPattern(NOTIFICATION_EVENTS.FRIEND_REQUESTED)
  async onFriendRequested(
    @Payload({ schema: schemas['friend.requested'] }) event: NotificationEvent<'friend.requested'>,
  ) {
    await this.notificationService.notifyFriendRequest(event)
  }

  @EventPattern(NOTIFICATION_EVENTS.FRIEND_ACCEPTED)
  async onFriendAccepted(
    @Payload({ schema: schemas['friend.accepted'] }) event: NotificationEvent<'friend.accepted'>,
  ) {
    await this.notificationService.notifyFriendAccepted(event)
  }

  @EventPattern(NOTIFICATION_EVENTS.TRACK_PUBLISHED)
  async onTrackPublished(
    @Payload({ schema: schemas['track.published'] }) event: NotificationEvent<'track.published'>,
  ) {
    await this.notificationService.notifyNewRelease(event)
  }

  @EventPattern(NOTIFICATION_EVENTS.RELEASE_PUBLISHED)
  async onReleasePublished(
    @Payload({ schema: schemas['release.published'] })
    event: NotificationEvent<'release.published'>,
  ) {
    await this.notificationService.notifyReleasePublished(event)
  }

  @EventPattern(NOTIFICATION_EVENTS.USER_PURGED)
  async onUserPurged(
    @Payload({ schema: schemas['user.purged'] }) event: NotificationEvent<'user.purged'>,
  ) {
    await this.notificationService.deleteAll(event.userId)
  }
}
