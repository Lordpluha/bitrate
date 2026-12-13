import type { Audience, Channel, Locale } from '@bitrate/support-core'
import { normalizePagination, type PaginationInput } from '@common/pagination'
import { PrismaService } from '@infra/prisma/prisma.service'
import { Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AUDIENCE_TO_DB, CHANNEL_TO_DB } from '../chat/support-enum-maps'
import { type PaginatedSupportKnowledgeGapEntity, SupportKnowledgeGapEntity } from './entities'

/** The knowledge gaps filters plus the page. */
export type SupportKnowledgeGapsQuery = PaginationInput & {
  channel?: Channel
  audience?: Audience
  locale?: Locale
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
      outcome: { in: ['UNGROUNDED', 'HANDED_OFF'] },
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
    // The question is the user's latest message before the reply; one lookup per row of a page.
    const questions = await Promise.all(
      rows.map((row) =>
        this.prisma.supportMessage.findFirst({
          where: {
            conversationId: row.conversationId,
            role: 'USER',
            createdAt: { lte: row.createdAt },
          },
          orderBy: { createdAt: 'desc' },
          select: { text: true },
        }),
      ),
    )
    return {
      data: rows.map((row, at) => SupportKnowledgeGapEntity.from(row, questions[at]?.text ?? null)),
      total,
      page,
      limit,
    }
  }
}
