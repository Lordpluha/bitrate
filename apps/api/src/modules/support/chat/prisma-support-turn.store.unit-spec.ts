import type { PrismaService } from '@infra/prisma/prisma.service'
import { describe, expect, it, jest } from '@jest/globals'
import { PrismaSupportTurnStore } from './prisma-support-turn.store'
import type { TurnUpdate } from './support-turn-store'

function setup() {
  const tx = {
    supportMessage: {
      create: jest.fn<(args: unknown) => Promise<unknown>>().mockResolvedValue({}),
    },
    supportConversation: {
      update: jest.fn<(args: unknown) => Promise<unknown>>().mockResolvedValue({}),
    },
    supportTicket: { upsert: jest.fn<(args: unknown) => Promise<unknown>>().mockResolvedValue({}) },
  }
  const prisma = { $transaction: async (run: (client: typeof tx) => Promise<void>) => run(tx) }
  return { tx, store: new PrismaSupportTurnStore(prisma as unknown as PrismaService) }
}

const turn = (update: Partial<TurnUpdate>): TurnUpdate => ({
  citations: [],
  state: 'bot',
  usage: { inputTokens: 1, outputTokens: 1 },
  ...update,
})

describe('PrismaSupportTurnStore.completeTurn', () => {
  it.each([
    ['answered', 'ANSWERED'],
    ['ungrounded', 'UNGROUNDED'],
    ['handed-off', 'HANDED_OFF'],
  ] as const)('stores a %s reply with its outcome', async (outcome, stored) => {
    const { tx, store } = setup()

    await store.completeTurn('c-1', turn({ assistantText: 'Reply.', outcome }))

    expect(tx.supportMessage.create).toHaveBeenCalledWith({
      data: { conversationId: 'c-1', role: 'ASSISTANT', text: 'Reply.', outcome: stored },
    })
  })

  it('stores a reply without an outcome as before', async () => {
    const { tx, store } = setup()

    await store.completeTurn('c-1', turn({ assistantText: 'Reply.' }))

    expect(tx.supportMessage.create).toHaveBeenCalledWith({
      data: { conversationId: 'c-1', role: 'ASSISTANT', text: 'Reply.' },
    })
  })
})
