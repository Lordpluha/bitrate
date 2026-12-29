import { Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import {
  type FollowNotificationJob,
  type FriendAcceptedNotificationJob,
  type FriendRequestNotificationJob,
  type NewReleaseNotificationJob,
  NOTIFICATION_JOBS,
  type NotificationJobName,
  type ReleasePublishedNotificationJob,
  type UserPurgedNotificationJob,
} from './notification-outbox.events'

/**
 * Records notification events in the outbox (ADR-0086). Pass the transaction that makes the change:
 * the event is then stored exactly when the change is, and `NotificationOutboxRelay` sends it on.
 */
@Injectable()
export class NotificationsProducer {
  /** A user started following another user. */
  async followed(tx: Prisma.TransactionClient, job: FollowNotificationJob) {
    await this.record(tx, NOTIFICATION_JOBS.FOLLOW, job)
  }

  /** A friend request was sent. */
  async friendRequested(tx: Prisma.TransactionClient, job: FriendRequestNotificationJob) {
    await this.record(tx, NOTIFICATION_JOBS.FRIEND_REQUEST, job)
  }

  /** A friend request was accepted. */
  async friendAccepted(tx: Prisma.TransactionClient, job: FriendAcceptedNotificationJob) {
    await this.record(tx, NOTIFICATION_JOBS.FRIEND_ACCEPTED, job)
  }

  /** A track was published for the first time. */
  async trackPublished(tx: Prisma.TransactionClient, job: NewReleaseNotificationJob) {
    await this.record(tx, NOTIFICATION_JOBS.NEW_RELEASE, job)
  }

  /** A release went live. */
  async releasePublished(tx: Prisma.TransactionClient, job: ReleasePublishedNotificationJob) {
    await this.record(tx, NOTIFICATION_JOBS.RELEASE_PUBLISHED, job)
  }

  /** An account was deleted for good. */
  async userPurged(tx: Prisma.TransactionClient, job: UserPurgedNotificationJob) {
    await this.record(tx, NOTIFICATION_JOBS.USER_PURGED, job)
  }

  private async record(
    tx: Prisma.TransactionClient,
    name: NotificationJobName,
    payload: Prisma.InputJsonObject,
  ) {
    await tx.notificationOutbox.create({ data: { name, payload } })
  }
}
