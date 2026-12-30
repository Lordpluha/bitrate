import { ApiProperty } from '@nestjs/swagger'
import { SupportMessageEntity } from '../../chat/entities/support-message.entity.js'
import type { SupportTicket } from '../../generated/prisma/client.js'
import { handoffQuestionIds } from '../handoff-questions.js'
import { SupportInboxItemEntity, type SupportInboxRow } from './support-inbox-item.entity.js'

/** A handed-off conversation with its whole history, oldest message first. */
export class SupportInboxConversationEntity extends SupportInboxItemEntity {
  @ApiProperty({ type: [SupportMessageEntity] })
  messages: SupportMessageEntity[]

  /** The user messages that brought an operator in, for the inbox to highlight. */
  @ApiProperty({ type: [String], format: 'uuid' })
  handoffQuestionIds: string[]

  /** `row.messages` must be oldest first. */
  static fromHistory(
    row: SupportInboxRow & { ticket: SupportTicket },
  ): SupportInboxConversationEntity {
    const newestFirst = { ...row, messages: [...row.messages].reverse() }
    return Object.assign(
      new SupportInboxConversationEntity(),
      SupportInboxItemEntity.from(newestFirst),
      {
        messages: row.messages.map((message) => SupportMessageEntity.from(message)),
        handoffQuestionIds: handoffQuestionIds(row.messages),
      },
    )
  }
}
