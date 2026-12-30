import type { Audience, Channel, Locale } from '@bitrate/support-core'
import { Injectable, NotFoundException } from '@nestjs/common'
import type { SupportConversation } from '../generated/prisma/client.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { canAccessConversation, type SupportAccess } from './can-access-conversation.js'
import { SupportConversationEntity } from './entities/support-conversation.entity.js'
import { SUPPORT_ERRORS } from './errors/support.errors.js'
import { createGuestToken, hashGuestToken } from './guest-token.js'
import type { SupportConversationRow } from './support-conversation-row.js'
import {
  AUDIENCE_FROM_DB,
  AUDIENCE_TO_DB,
  CHANNEL_FROM_DB,
  CHANNEL_TO_DB,
  STATE_FROM_DB,
} from './support-enum-maps.js'

/** Creates support conversations and opens them for their owner. */
@Injectable()
export class SupportConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A guest gets a token to open the conversation later; a listener's is tied to them. */
  async create(input: { audience: Audience; locale: Locale; userId?: string }) {
    const token = input.userId ? undefined : createGuestToken()
    const row = await this.prisma.supportConversation.create({
      data: {
        audience: AUDIENCE_TO_DB[input.audience],
        locale: input.locale,
        ...(input.userId ? { userId: input.userId } : {}),
        ...(token ? { guestTokenHash: hashGuestToken(token) } : {}),
      },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    })
    return { conversation: SupportConversationEntity.from(row), ...(token ? { token } : {}) }
  }

  async view(id: string, access: SupportAccess): Promise<SupportConversationEntity> {
    const row = await this.prisma.supportConversation.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    })
    if (!(row && canAccessConversation(row, access))) {
      throw new NotFoundException(SUPPORT_ERRORS.CONVERSATION_NOT_FOUND)
    }
    return SupportConversationEntity.from(row)
  }

  /** The conversation as a turn needs it; 404 for a missing or foreign one. */
  async forTurn(id: string, access: SupportAccess): Promise<SupportConversationRow> {
    const row = await this.prisma.supportConversation.findUnique({ where: { id } })
    if (!(row && canAccessConversation(row, access))) {
      throw new NotFoundException(SUPPORT_ERRORS.CONVERSATION_NOT_FOUND)
    }
    return toRow(row)
  }

  /**
   * A messenger contact's conversation, created on their first message. One per contact: after
   * a resolve the same conversation continues, and the 90-day retention starts a new one.
   * Messenger contacts are anonymous listeners (#567).
   */
  async forContact(
    channel: MessengerChannel,
    externalId: string,
    locale: Locale,
  ): Promise<SupportConversationRow> {
    const row = await this.prisma.supportConversation.upsert({
      where: { channel_externalId: { channel: CHANNEL_TO_DB[channel], externalId } },
      create: { audience: 'LISTENER', channel: CHANNEL_TO_DB[channel], externalId, locale },
      update: {},
    })
    return toRow(row)
  }
}

/** The messenger channels; a web conversation is opened through `create` instead. */
type MessengerChannel = Exclude<Channel, 'web'>

function toRow(row: SupportConversation): SupportConversationRow {
  return {
    id: row.id,
    audience: AUDIENCE_FROM_DB[row.audience],
    locale: toLocale(row.locale),
    channel: CHANNEL_FROM_DB[row.channel],
    state: STATE_FROM_DB[row.state],
    inputTokens: row.inputTokens,
    outputTokens: row.outputTokens,
  }
}

function toLocale(value: string): Locale {
  return value === 'uk' || value === 'pl' ? value : 'en'
}
