import {
  MAX_FOLLOWERS_PER_EVENT,
  NOTIFICATION_EVENTS,
  NOTIFICATION_EVENTS_VERSION,
  type NotificationEventInput,
  type NotificationEventName,
  notificationEventSchemas,
} from '@bitrate/notification-contracts'
import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common'
import type { ClientProxy } from '@nestjs/microservices'
import { lastValueFrom, timeout } from 'rxjs'

/** Injection token of the RabbitMQ connection. */
export const NOTIFICATION_BROKER = Symbol('NOTIFICATION_BROKER')

/** How long a caller waits for the broker before the call fails. */
const PUBLISH_TIMEOUT_MS = 5_000

/** Splits followers into lists one event can carry; repeating a part after a failure is safe. */
function* inParts(ids: string[]) {
  for (let i = 0; i < ids.length; i += MAX_FOLLOWERS_PER_EVENT) {
    yield ids.slice(i, i + MAX_FOLLOWERS_PER_EVENT)
  }
}

/** Publishes notification events. Every method rejects when the broker does not take the event. */
@Injectable()
export class NotificationsProducer implements OnApplicationShutdown {
  constructor(@Inject(NOTIFICATION_BROKER) private readonly broker: ClientProxy) {}

  /** A user started following another user. */
  async followed(event: NotificationEventInput<'user.followed'>) {
    await this.publish(NOTIFICATION_EVENTS.USER_FOLLOWED, event)
  }

  /** A friend request was sent. */
  async friendRequested(event: NotificationEventInput<'friend.requested'>) {
    await this.publish(NOTIFICATION_EVENTS.FRIEND_REQUESTED, event)
  }

  /** A friend request was accepted. */
  async friendAccepted(event: NotificationEventInput<'friend.accepted'>) {
    await this.publish(NOTIFICATION_EVENTS.FRIEND_ACCEPTED, event)
  }

  /** A track was published for the first time. `followerIds` may be of any length. */
  async trackPublished(event: NotificationEventInput<'track.published'>) {
    for (const followerIds of inParts(event.followerIds)) {
      await this.publish(NOTIFICATION_EVENTS.TRACK_PUBLISHED, { ...event, followerIds })
    }
  }

  /** A release went live. `followerIds` may be of any length. */
  async releasePublished(event: NotificationEventInput<'release.published'>) {
    for (const followerIds of inParts(event.followerIds)) {
      await this.publish(NOTIFICATION_EVENTS.RELEASE_PUBLISHED, { ...event, followerIds })
    }
  }

  /** An account was deleted for good. */
  async userPurged(event: NotificationEventInput<'user.purged'>) {
    await this.publish(NOTIFICATION_EVENTS.USER_PURGED, event)
  }

  async onApplicationShutdown() {
    await this.broker.close()
  }

  private async publish<Name extends NotificationEventName>(
    name: Name,
    event: NotificationEventInput<Name>,
  ) {
    const payload = notificationEventSchemas[name].parse({
      ...event,
      v: NOTIFICATION_EVENTS_VERSION,
    })
    try {
      await lastValueFrom(this.broker.emit(name, payload).pipe(timeout(PUBLISH_TIMEOUT_MS)), {
        defaultValue: undefined,
      })
    } catch (cause) {
      // Nest rejects with a plain object or a string when the broker is unreachable
      throw new Error(`RabbitMQ did not accept ${name}`, { cause })
    }
  }
}
