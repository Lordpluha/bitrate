import type { PrismaService } from '@infra/prisma/prisma.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { PrismaSupportTurnStore } from './prisma-support-turn.store'
import { SUPPORT_HISTORY_MESSAGES } from './support-limits'
import type { TurnUpdate } from './support-turn-store'

const NOW = new Date('2026-12-01T10:00:00.000Z')

type Call = (args: unknown) => Promise<unknown>

function setup(rows: { role: string; text: string }[] = []) {
  const tx = {
    supportMessage: { create: jest.fn<Call>(async () => ({})) },
    supportConversation: { update: jest.fn<Call>(async () => ({})) },
    supportTicket: { upsert: jest.fn<Call>(async () => ({})) },
  }
  const prisma = {
    supportMessage: {
      create: jest.fn<Call>(async () => ({})),
      findMany: jest.fn<Call>(async () => rows),
    },
    supportConversation: { update: jest.fn<Call>(async () => ({})) },
    $transaction: jest.fn(async (run: (client: typeof tx) => Promise<void>) => run(tx)),
  }
  const store = new PrismaSupportTurnStore(prisma as unknown as PrismaService)
  return { store, prisma, tx }
}

const update = (overrides: Partial<TurnUpdate> = {}): TurnUpdate => ({
  citations: [],
  state: 'bot',
  usage: { inputTokens: 120, outputTokens: 30 },
  ...overrides,
})

describe('PrismaSupportTurnStore', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('stores a user message', async () => {
    const { store, prisma } = setup()
    await store.addUserMessage('c1', 'Hello')
    expect(prisma.supportMessage.create).toHaveBeenCalledWith({
      data: { conversationId: 'c1', role: 'USER', text: 'Hello' },
    })
  })

  it('reads recent history oldest first, without the message just added', async () => {
    const { store, prisma } = setup([
      { role: 'USER', text: 'just added' },
      { role: 'ASSISTANT', text: 'second' },
      { role: 'USER', text: 'first' },
    ])
    await expect(store.history('c1')).resolves.toStrictEqual([
      { role: 'user', text: 'first' },
      { role: 'assistant', text: 'second' },
    ])
    expect(prisma.supportMessage.findMany).toHaveBeenCalledWith({
      where: { conversationId: 'c1' },
      orderBy: { createdAt: 'desc' },
      take: SUPPORT_HISTORY_MESSAGES + 1,
      select: { role: true, text: true },
    })
  })

  it('touches a conversation with the current time', async () => {
    const { store, prisma } = setup()
    await store.touch('c1')
    expect(prisma.supportConversation.update).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: { lastMessageAt: NOW },
    })
  })

  describe('completeTurn', () => {
    it('stores the answer with its citations, keeping a url only when present', async () => {
      const { store, tx } = setup()
      await store.completeTurn(
        'c1',
        update({
          assistantText: 'Answer',
          citations: [
            { chunkId: 'k1', title: 'Payouts', url: 'https://bitrate.fm/help/payouts' },
            { chunkId: 'k2', title: 'Terms' },
          ],
        }),
      )
      expect(tx.supportMessage.create).toHaveBeenCalledTimes(1)
      expect(tx.supportMessage.create.mock.calls[0]?.[0]).toStrictEqual({
        data: {
          conversationId: 'c1',
          role: 'ASSISTANT',
          text: 'Answer',
          citations: [
            { chunkId: 'k1', title: 'Payouts', url: 'https://bitrate.fm/help/payouts' },
            { chunkId: 'k2', title: 'Terms' },
          ],
        },
      })
    })

    it('stores an answer without citations without a citations field', async () => {
      const { store, tx } = setup()
      await store.completeTurn('c1', update({ assistantText: 'Answer' }))
      expect(tx.supportMessage.create.mock.calls[0]?.[0]).toStrictEqual({
        data: { conversationId: 'c1', role: 'ASSISTANT', text: 'Answer' },
      })
    })

    it.each([
      ['answered', 'ANSWERED'],
      ['ungrounded', 'UNGROUNDED'],
      ['handed-off', 'HANDED_OFF'],
    ] as const)('stores a %s reply with its outcome', async (outcome, stored) => {
      const { store, tx } = setup()
      await store.completeTurn('c1', update({ assistantText: 'Answer', outcome }))
      expect(tx.supportMessage.create.mock.calls[0]?.[0]).toStrictEqual({
        data: { conversationId: 'c1', role: 'ASSISTANT', text: 'Answer', outcome: stored },
      })
    })

    it('stores no message when nothing was said', async () => {
      const { store, tx } = setup()
      await store.completeTurn('c1', update())
      expect(tx.supportMessage.create).not.toHaveBeenCalled()
    })

    it('updates state, token counters and activity in the transaction', async () => {
      const { store, tx } = setup()
      await store.completeTurn('c1', update({ state: 'waiting_operator' }))
      expect(tx.supportConversation.update).toHaveBeenCalledWith({
        where: { id: 'c1' },
        data: {
          state: 'WAITING_OPERATOR',
          inputTokens: { increment: 120 },
          outputTokens: { increment: 30 },
          lastMessageAt: NOW,
        },
      })
    })

    it('opens or reopens the ticket when the turn hands over to an operator', async () => {
      const { store, tx } = setup()
      await store.completeTurn('c1', update({ ticketReason: 'asked for a person' }))
      expect(tx.supportTicket.upsert).toHaveBeenCalledWith({
        where: { conversationId: 'c1' },
        create: { conversationId: 'c1', reason: 'asked for a person' },
        update: { reason: 'asked for a person', status: 'OPEN', resolvedAt: null },
      })
    })

    it('leaves the ticket alone without a handover', async () => {
      const { store, tx } = setup()
      await store.completeTurn('c1', update({ assistantText: 'Answer' }))
      expect(tx.supportTicket.upsert).not.toHaveBeenCalled()
    })
  })
})
