import type { NotificationEvent } from '@bitrate/notification-contracts'
import { Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from './generated/prisma/client.js'
import { PrismaService } from './prisma/prisma.service.js'

/** Notifications that may come again once the previous one is read. */
const REPEATABLE = { in: ['FOLLOW', 'FRIEND_ACCEPTED'] } satisfies Prisma.EnumNotificationTypeFilter

type NewNotification = Prisma.NotificationCreateManyInput & { dedupeKey: string }
/** What a "New release" row says, the same for every follower. */
type NewReleaseMessage = { body: string; dedupeKey: string; payload: Prisma.InputJsonObject }

/**
 * Writes notifications for the API's events and reads them back for their owner. Handling an
 * event twice is safe: `dedupeKey` lets the database skip the rows that already exist.
 * `title`/`body` are an English fallback; clients render from `type` + `payload`.
 */
@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  /** "X started following you", once per unread follow. */
  async notifyFollow({ follower, followingId }: NotificationEvent<'user.followed'>) {
    await this.save([
      {
        userId: followingId,
        type: 'FOLLOW',
        title: 'New follower',
        body: `${follower.username} started following you`,
        payload: { actorId: follower.id, actorUsername: follower.username },
        dedupeKey: `follow-${follower.id}`,
      },
    ])
  }

  /** "X wants to be friends", once per request. */
  async notifyFriendRequest(event: NotificationEvent<'friend.requested'>) {
    const { requestId, sender, receiverId } = event
    await this.save([
      {
        userId: receiverId,
        type: 'FRIEND_REQUEST',
        title: 'Friend request',
        body: `${sender.username} wants to be friends`,
        payload: { actorId: sender.id, actorUsername: sender.username, requestId },
        dedupeKey: `friend-request-${requestId}`,
      },
    ])
  }

  /** "X accepted your friend request", once per unread. */
  async notifyFriendAccepted({ accepter, requesterId }: NotificationEvent<'friend.accepted'>) {
    await this.save([
      {
        userId: requesterId,
        type: 'FRIEND_ACCEPTED',
        title: 'Friend request accepted',
        body: `${accepter.username} accepted your friend request`,
        payload: { actorId: accepter.id, actorUsername: accepter.username },
        dedupeKey: `friend-accepted-${accepter.id}`,
      },
    ])
  }

  /** "New release from {artist}" about a single track. */
  async notifyNewRelease(event: NotificationEvent<'track.published'>) {
    const { track } = event
    await this.notifyFollowers(event, {
      body: track.title,
      dedupeKey: `new-release-${track.id}`,
      payload: { trackId: track.id, trackTitle: track.title },
    })
  }

  /**
   * "New release from {artist}" about a whole release. The payload keeps the track fields older
   * clients link with, pointing at the first track.
   */
  async notifyReleasePublished(event: NotificationEvent<'release.published'>) {
    const { album, firstTrack, followerMessage } = event
    await this.notifyFollowers(event, {
      body: album.title,
      dedupeKey: `release-published-${album.id}`,
      payload: {
        trackId: firstTrack.id,
        trackTitle: firstTrack.title,
        albumId: album.id,
        albumTitle: album.title,
        ...(followerMessage && {
          artistMessage: followerMessage.text,
          artistMessageAiGenerated: followerMessage.aiGenerated,
        }),
      },
    })
  }

  /** Deletes everything stored for a user whose account is gone. */
  async deleteAll(userId: string) {
    await this.prisma.notification.deleteMany({ where: { userId } })
  }

  /** One page of the user's notifications, newest first, with the number of unread ones. */
  async list(userId: string, page: number, limit: number) {
    const [data, total, unread] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ])
    return { data, total, unread, page, limit }
  }

  async read(userId: string, id: string) {
    const found = await this.markRead({ userId, id })
    if (!found) throw new NotFoundException('Notification not found')
  }

  async readAll(userId: string) {
    await this.markRead({ userId, readAt: null })
  }

  /** Marks the rows read and frees the keys of the repeatable ones. Returns how many matched. */
  private async markRead(where: Prisma.NotificationWhereInput) {
    const [, { count }] = await this.prisma.$transaction([
      this.prisma.notification.updateMany({
        where: { ...where, type: REPEATABLE },
        data: { dedupeKey: null },
      }),
      this.prisma.notification.updateMany({ where, data: { readAt: new Date() } }),
    ])
    return count
  }

  private async notifyFollowers(
    { artist, followerIds }: Pick<NotificationEvent<'track.published'>, 'artist' | 'followerIds'>,
    { payload, ...message }: NewReleaseMessage,
  ) {
    await this.save(
      followerIds.map((userId) => ({
        ...message,
        userId,
        type: 'NEW_RELEASE',
        title: `New release from ${artist.username}`,
        payload: { ...payload, artistId: artist.id, artistName: artist.username },
      })),
    )
  }

  private async save(data: NewNotification[]) {
    await this.prisma.notification.createMany({ data, skipDuplicates: true })
  }
}
