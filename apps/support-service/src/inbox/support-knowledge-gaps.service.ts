import type { Audience, Channel, Locale } from '@bitrate/support-core'
import { Injectable } from '@nestjs/common'
import { AUDIENCE_TO_DB, CHANNEL_TO_DB, OUTCOME_TO_DB } from '../chat/support-enum-maps.js'
import type { Prisma } from '../generated/prisma/client.js'
import { normalizePagination, type PaginationInput } from '../pagination.js'
import { PrismaService } from '../prisma/prisma.service.js'
import {
  type KnowledgeGapOutcome,
  type PaginatedSupportKnowledgeGapEntity,
  SupportKnowledgeGapEntity,
  type SupportKnowledgeGapRow,
} from './entities/index.js'

/** The knowledge gaps filters plus the page. */
export type SupportKnowledgeGapsQuery = PaginationInput & {
  channel?: Channel
  audience?: Audience
  locale?: Locale
  outcome?: KnowledgeGapOutcome
}

/**
 * Questions the assistant could not answer from the help articles (spec "Knowledge gaps"):
 * replies without sources and handoffs, newest first, so the team knows which article to
 * write. Read-only; the rows follow the conversations' 90-day retention.
 */
@Injectable()
export class SupportKnowledgeGapsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: SupportKnowledgeGapsQuery): Promise<PaginatedSupportKnowledgeGapEntity> {
    const { page, limit, skip } = normalizePagination(query.page, query.limit)
    const where: Prisma.SupportMessageWhereInput = {
      role: 'ASSISTANT',
      outcome: query.outcome ? OUTCOME_TO_DB[query.outcome] : { in: ['UNGROUNDED', 'HANDED_OFF'] },
      conversation: {
        ...(query.channel ? { channel: CHANNEL_TO_DB[query.channel] } : {}),
        ...(query.audience ? { audience: AUDIENCE_TO_DB[query.audience] } : {}),
        ...(query.locale ? { locale: query.locale } : {}),
      },
    }
    const [rows, total] = await Promise.all([
      this.prisma.supportMessage.findMany({
        where,
        include: { conversation: { include: { ticket: { select: { id: true } } } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.supportMessage.count({ where }),
    ])
    const questions = await Promise.all(rows.map((row) => this.questionOf(row)))
    return {
      data: rows.map((row, at) => SupportKnowledgeGapEntity.from(row, questions[at] ?? null)),
      total,
      page,
      limit,
    }
  }

  /**
   * The user's latest message before the reply. A handoff that follows a reply without sources
   * is the user accepting the offer ("yes"), so it shows the question behind that reply instead.
   */
  private async questionOf(row: SupportKnowledgeGapRow): Promise<string | null> {
    let before = row.createdAt
    if (row.outcome === 'HANDED_OFF') {
      const previous = await this.prisma.supportMessage.findFirst({
        where: { conversationId: row.conversationId, role: 'ASSISTANT', createdAt: { lt: before } },
        orderBy: { createdAt: 'desc' },
        select: { outcome: true, createdAt: true },
      })
      if (previous?.outcome === 'UNGROUNDED') before = previous.createdAt
    }
    const question = await this.prisma.supportMessage.findFirst({
      where: { conversationId: row.conversationId, role: 'USER', createdAt: { lte: before } },
      orderBy: { createdAt: 'desc' },
      select: { text: true },
    })
    return question?.text ?? null
  }
}
