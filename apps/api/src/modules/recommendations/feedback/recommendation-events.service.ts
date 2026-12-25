import { readUserSettings } from '@common/user-settings'
import { PrismaService } from '@infra/prisma/prisma.service'
import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PLAYBACK_EVENT_RETENTION_MONTHS } from '../playback-events/playback-events.service'
import type { RecommendationEventInput } from './dtos/record-recommendation-events.dto'

const RETENTION_BATCH_SIZE = 10_000

/** Owns `RecommendationEvent`: impressions of and actions on recommended tracks (AC-12). */
@Injectable()
export class RecommendationEventsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Stores a batch; nothing during a private session, and events for unknown tracks drop. */
  async record(userId: string, events: readonly RecommendationEventInput[]) {
    const { privateSession } = await readUserSettings(this.prisma, userId)
    if (privateSession) return { recorded: 0 }

    const known = await this.prisma.track.findMany({
      where: { id: { in: [...new Set(events.map(({ trackId }) => trackId))] } },
      select: { id: true },
    })
    const ids = new Set(known.map(({ id }) => id))
    const data = events
      .filter(({ trackId }) => ids.has(trackId))
      .map((event) => ({
        userId,
        trackId: event.trackId,
        surface: event.surface,
        action: event.action,
        reasonKind: event.reasonKind ?? null,
        position: event.position,
        exploration: event.exploration ?? false,
        occurredAt: new Date(event.occurredAt),
      }))
    if (data.length === 0) return { recorded: 0 }
    const { count } = await this.prisma.recommendationEvent.createMany({ data })
    return { recorded: count }
  }

  /** Deletes events older than the playback retention, in batches. Returns how many. */
  async removeExpired(): Promise<number> {
    const cutoff = new Date(Date.now())
    cutoff.setUTCMonth(cutoff.getUTCMonth() - PLAYBACK_EVENT_RETENTION_MONTHS)
    let removed = 0
    for (;;) {
      const deleted = await this.prisma.$executeRaw(Prisma.sql`
        DELETE FROM "RecommendationEvent"
        WHERE id IN (
          SELECT id FROM "RecommendationEvent" WHERE "occurredAt" < ${cutoff}
          LIMIT ${RETENTION_BATCH_SIZE}
        )
      `)
      removed += deleted
      if (deleted < RETENTION_BATCH_SIZE) return removed
    }
  }
}
