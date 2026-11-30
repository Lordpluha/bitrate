import { normalizePagination } from '@common/pagination'
import { readUserSettings } from '@common/user-settings'
import { PrismaService } from '@infra/prisma/prisma.service'
import { PlaybackEventsService } from '@modules/recommendations/playback-events/playback-events.service'
import { PUBLIC_TRACK_SQL, PUBLIC_TRACK_WHERE } from '@modules/tracks/orm'
import type { UserEntity } from '@modules/users'
import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'

/** The track select value. */
const TRACK_SELECT = {
  id: true,
  title: true,
  cover: true,
  duration: true,
  artistId: true,
  artist: { select: { id: true, username: true, avatar: true } },
} as const

/** Represents the history service. */
@Injectable()
export class HistoryService {
  /** Creates a new instance. */
  constructor(
    private readonly prisma: PrismaService,
    /** Owns the playback events that clearing the history also has to remove. */
    private readonly playbackEvents: PlaybackEventsService,
  ) {}

  /**
   * Records a listen. During a private session nothing is stored, so the listen never reaches
   * history, recommendations, charts, play counts or friend activity.
   */
  async record(userId: UserEntity['id'], trackId: string) {
    const { privateSession } = await readUserSettings(this.prisma, userId)
    if (privateSession) return { recorded: false as const, id: null, listenedAt: null }
    const entry = await this.prisma.listeningHistory.create({
      data: { userId, trackId },
      select: { id: true, listenedAt: true },
    })
    return { recorded: true as const, ...entry }
  }

  /** Runs the get history operation. */
  async getHistory(userId: UserEntity['id'], page = 1, limit = 20) {
    const pagination = normalizePagination(page, limit)

    const historyWhere = {
      userId,
      track: PUBLIC_TRACK_WHERE,
    }
    const [latestTracks, countRows] = await Promise.all([
      this.prisma.listeningHistory.groupBy({
        by: ['trackId'],
        where: historyWhere,
        _max: { listenedAt: true },
        orderBy: [{ _max: { listenedAt: 'desc' } }, { trackId: 'asc' }],
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.queryRaw<Array<{ total: bigint }>>(Prisma.sql`
        SELECT COUNT(DISTINCT h."trackId")::bigint AS total
        FROM "ListeningHistory" h
        JOIN "Track" t ON t.id = h."trackId"
        WHERE h."userId" = ${userId}::uuid
          AND ${PUBLIC_TRACK_SQL}
      `),
    ])
    const total = Number(countRows[0]?.total ?? 0n)

    const trackIds = latestTracks.map(({ trackId }) => trackId)
    if (trackIds.length === 0) {
      return {
        data: [],
        total,
        page: pagination.page,
        limit: pagination.limit,
      }
    }

    const entries = await this.prisma.listeningHistory.findMany({
      where: { ...historyWhere, trackId: { in: trackIds } },
      orderBy: { listenedAt: 'desc' },
      distinct: ['trackId'],
      select: { id: true, listenedAt: true, trackId: true, track: { select: TRACK_SELECT } },
    })

    const byTrackId = new Map(entries.map((e) => [e.trackId, e]))
    return {
      data: trackIds.flatMap((id) => {
        const entry = byTrackId.get(id)
        return entry ? [entry] : []
      }),
      total,
      page: pagination.page,
      limit: pagination.limit,
    }
  }

  /** Runs the clear all operation. */
  async clearAll(userId: UserEntity['id']) {
    /* Events first: if either step fails, the history is still visible and a retry finishes it. */
    await this.playbackEvents.forget(userId)
    await this.prisma.listeningHistory.deleteMany({ where: { userId } })
  }

  /** Removes one track from the history, together with its playback events. */
  async removeTrack(userId: UserEntity['id'], trackId: string) {
    await this.playbackEvents.forget(userId, trackId)
    await this.prisma.listeningHistory.deleteMany({ where: { userId, trackId } })
  }
}
