import type { PrismaService } from '@infra/prisma/prisma.service'
import { jest } from '@jest/globals'
import type { SupportConversation, SupportMessage } from '@prisma/client'
import { SupportConversationsService } from '../support-conversations.service'

export type ConversationWithMessages = SupportConversation & { messages: SupportMessage[] }

type Call = (args: unknown) => Promise<unknown>

export const CREATED_AT = new Date('2026-12-01T10:00:00.000Z')

export function conversationRow(
  overrides: Partial<ConversationWithMessages> = {},
): ConversationWithMessages {
  return {
    id: 'c1',
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    audience: 'LISTENER',
    channel: 'WEB',
    locale: 'en',
    state: 'BOT',
    guestTokenHash: null,
    userId: 'u1',
    externalId: null,
    inputTokens: 0,
    outputTokens: 0,
    lastMessageAt: CREATED_AT,
    messages: [],
    ...overrides,
  }
}

/** A service over a Prisma double whose conversation queries return `row`. */
export function setupConversations(row: ConversationWithMessages | null = conversationRow()) {
  const prisma = {
    supportConversation: {
      create: jest.fn<Call>(async () => row),
      findUnique: jest.fn<Call>(async () => row),
      upsert: jest.fn<Call>(async () => row),
    },
  }
  const service = new SupportConversationsService(prisma as unknown as PrismaService)
  return { service, prisma }
}
