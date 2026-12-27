import type { NotificationsProducer as NotificationClient } from '@bitrate/notification-client'
import type { PrismaService } from '@infra/prisma/prisma.service'
import { PUBLIC_ALBUM_WHERE } from '@modules/albums/orm'
import { findApprovedFollowerMessage } from '@modules/promotion/follower-message'
import { PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import type { z } from 'zod'
import type { NotificationSender } from './notification-outbox-relay.service'
import {
  type FollowNotificationJob,
  type FriendAcceptedNotificationJob,
  type FriendRequestNotificationJob,
  type NewReleaseNotificationJob,
  NOTIFICATION_JOBS,
  parseFollowJob,
  parseFriendAcceptedJob,
  parseFriendRequestJob,
  parseNewReleaseJob,
  parseReleasePublishedJob,
  parseUserPurgedJob,
  type ReleasePublishedNotificationJob,
} from './notifications.queue'

const ACCOUNT_SELECT = { id: true, username: true } as const
const ACTIVE = { deletedAt: null } as const

/** The parsed payload; a malformed one throws and so stays in the outbox. */
function valid<T>(parsed: z.ZodSafeParseResult<T>): T {
  if (!parsed.success) throw parsed.error
  return parsed.data
}

/**
 * Publishes events to notifications-service. The service cannot read this database (ADR-0085), so
 * each event is completed here with the names and followers it needs. Nothing is sent once the
 * subject is gone or no longer public.
 */
export class NotificationEventsSender implements NotificationSender {
  constructor(
    private readonly prisma: PrismaService,
    private readonly client: NotificationClient,
  ) {}

  async send(name: string, payload: unknown) {
    switch (name) {
      case NOTIFICATION_JOBS.FOLLOW:
        await this.followed(valid(parseFollowJob(payload)))
        return
      case NOTIFICATION_JOBS.FRIEND_REQUEST:
        await this.friendRequested(valid(parseFriendRequestJob(payload)))
        return
      case NOTIFICATION_JOBS.FRIEND_ACCEPTED:
        await this.friendAccepted(valid(parseFriendAcceptedJob(payload)))
        return
      case NOTIFICATION_JOBS.NEW_RELEASE:
        await this.trackPublished(valid(parseNewReleaseJob(payload)))
        return
      case NOTIFICATION_JOBS.RELEASE_PUBLISHED:
        await this.releasePublished(valid(parseReleasePublishedJob(payload)))
        return
      case NOTIFICATION_JOBS.USER_PURGED:
        await this.client.userPurged(valid(parseUserPurgedJob(payload)))
        return
      default:
        throw new Error(`Unknown notification event ${name}`)
    }
  }

  private async followed({ followerId, followingId }: FollowNotificationJob) {
    const follow = await this.prisma.userFollow.findUnique({
      where: { followerId_followingId: { followerId, followingId } },
      select: {
        follower: { select: { ...ACCOUNT_SELECT, deletedAt: true } },
        following: { select: { deletedAt: true } },
      },
    })
    if (!follow || follow.follower.deletedAt || follow.following.deletedAt) return
    const { id, username } = follow.follower
    await this.client.followed({ follower: { id, username }, followingId })
  }

  private async friendRequested({ requestId }: FriendRequestNotificationJob) {
    const request = await this.prisma.friendRequest.findFirst({
      where: { id: requestId, sender: ACTIVE, receiver: ACTIVE },
      select: { receiverId: true, sender: { select: ACCOUNT_SELECT } },
    })
    if (request) await this.client.friendRequested({ requestId, ...request })
  }

  private async friendAccepted({ accepterId, requesterId }: FriendAcceptedNotificationJob) {
    /* friendships are stored with the smaller id first */
    const [userAId, userBId] =
      accepterId < requesterId ? [accepterId, requesterId] : [requesterId, accepterId]
    const friendship = await this.prisma.friendship.findFirst({
      where: { userAId, userBId, userA: ACTIVE, userB: ACTIVE },
      select: { userA: { select: ACCOUNT_SELECT }, userB: { select: ACCOUNT_SELECT } },
    })
    if (!friendship) return
    const accepter = accepterId === userAId ? friendship.userA : friendship.userB
    await this.client.friendAccepted({ accepter, requesterId })
  }

  private async trackPublished({ trackId }: NewReleaseNotificationJob) {
    const track = await this.prisma.track.findFirst({
      where: { id: trackId, ...PUBLIC_TRACK_WHERE, artist: { deletedAt: null } },
      select: { id: true, title: true, artist: { select: ACCOUNT_SELECT } },
    })
    if (!track) return
    await this.client.trackPublished({
      artist: track.artist,
      track: { id: track.id, title: track.title },
      followerIds: await this.findFollowerIds(track.artist.id),
    })
  }

  private async releasePublished({ albumId }: ReleasePublishedNotificationJob) {
    const album = await this.prisma.album.findFirst({
      where: { id: albumId, ...PUBLIC_ALBUM_WHERE, artist: { deletedAt: null } },
      select: {
        id: true,
        title: true,
        publishedAt: true,
        artist: { select: ACCOUNT_SELECT },
        tracks: {
          where: { track: PUBLIC_TRACK_WHERE },
          orderBy: [{ discNumber: 'asc' }, { trackNumber: 'asc' }],
          take: 1,
          select: { track: { select: { id: true, title: true } } },
        },
      },
    })
    const firstTrack = album?.tracks[0]?.track
    if (!(album?.publishedAt && firstTrack)) return
    const message = await findApprovedFollowerMessage(this.prisma, album.id, album.publishedAt)
    await this.client.releasePublished({
      artist: album.artist,
      album: { id: album.id, title: album.title },
      firstTrack,
      followerIds: await this.findFollowerIds(album.artist.id),
      ...(message && { followerMessage: message }),
    })
  }

  private async findFollowerIds(artistId: string) {
    const followers = await this.prisma.userFollowedArtist.findMany({
      where: { artistId, user: { deletedAt: null } },
      select: { userId: true },
    })
    return followers.map(({ userId }) => userId)
  }
}
