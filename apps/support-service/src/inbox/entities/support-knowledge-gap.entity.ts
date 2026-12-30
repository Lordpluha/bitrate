import type { Audience, Channel } from '@bitrate/support-core'
import { ApiProperty } from '@nestjs/swagger'
import { AUDIENCE_FROM_DB, CHANNEL_FROM_DB } from '../../chat/support-enum-maps.js'
import type { SupportConversation, SupportMessage } from '../../generated/prisma/client.js'
import { SUPPORT_AUDIENCES, SUPPORT_CHANNELS } from '../support-inbox-filter.js'

export const KNOWLEDGE_GAP_OUTCOMES = ['ungrounded', 'handed-off'] as const

/** Why a reply is a knowledge gap: no sources, or passed to an operator. */
export type KnowledgeGapOutcome = (typeof KNOWLEDGE_GAP_OUTCOMES)[number]

/** An assistant reply without sources or handed to an operator, with its conversation. */
export type SupportKnowledgeGapRow = SupportMessage & {
  conversation: SupportConversation & { ticket: { id: string } | null }
}

/** A question the assistant could not answer from the help articles. */
export class SupportKnowledgeGapEntity {
  /** The assistant reply's id. */
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty({ format: 'uuid' })
  conversationId: string

  /** The user message the reply answered; null when it is gone. */
  @ApiProperty({ type: String, nullable: true })
  question: string | null

  @ApiProperty()
  reply: string

  /** `ungrounded`: answered without sources; `handed-off`: passed to an operator. */
  @ApiProperty({ enum: KNOWLEDGE_GAP_OUTCOMES })
  outcome: KnowledgeGapOutcome

  @ApiProperty({ enum: SUPPORT_CHANNELS })
  channel: Channel

  @ApiProperty({ enum: SUPPORT_AUDIENCES })
  audience: Audience

  @ApiProperty({ enum: ['en', 'uk', 'pl'] })
  locale: string

  /** Whether the conversation is in the operator inbox, which opens only those with a ticket. */
  @ApiProperty()
  inInbox: boolean

  @ApiProperty()
  createdAt: Date

  static from(row: SupportKnowledgeGapRow, question: string | null): SupportKnowledgeGapEntity {
    return Object.assign(new SupportKnowledgeGapEntity(), {
      id: row.id,
      conversationId: row.conversationId,
      question,
      reply: row.text,
      outcome: row.outcome === 'HANDED_OFF' ? 'handed-off' : 'ungrounded',
      channel: CHANNEL_FROM_DB[row.conversation.channel],
      audience: AUDIENCE_FROM_DB[row.conversation.audience],
      locale: row.conversation.locale,
      inInbox: row.conversation.ticket !== null,
      createdAt: row.createdAt,
    })
  }
}

/** A page of knowledge gaps, newest first. */
export class PaginatedSupportKnowledgeGapEntity {
  @ApiProperty({ type: [SupportKnowledgeGapEntity] })
  data: SupportKnowledgeGapEntity[]

  @ApiProperty()
  total: number

  @ApiProperty()
  page: number

  @ApiProperty()
  limit: number
}
