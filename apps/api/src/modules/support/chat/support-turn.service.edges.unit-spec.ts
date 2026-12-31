import type { SupportEvent } from '@bitrate/support-core'
import { describe, expect, it } from '@jest/globals'
import {
  collect,
  conversation,
  FakeBudget,
  FakeTurnStore,
  scriptedResponder,
} from './__tests__/support-turn.fakes'
import type { SupportResponder } from './support-responder'
import { SupportTurnService } from './support-turn.service'
import type { SupportTurnDeps } from './support-turn-deps'

const USAGE = { inputTokens: 10, outputTokens: 5 }
const DONE: SupportEvent = { type: 'done', outcome: 'answered', grounded: true, usage: USAGE }

function setup(overrides: Partial<SupportTurnDeps> = {}) {
  const store = new FakeTurnStore()
  const deps: SupportTurnDeps = {
    store,
    budget: new FakeBudget(),
    responder: scriptedResponder([{ type: 'text-delta', text: 'Hi.' }, DONE]),
    handoffText: () => Promise.resolve('An operator will reply here.'),
    conversationTokenCap: 1_000,
    ...overrides,
  }
  return { service: new SupportTurnService(deps), store }
}

describe('SupportTurnService edge cases', () => {
  it('only stores the message while the conversation waits for an operator', async () => {
    const { service, store } = setup()

    const events = await collect(service.run(conversation({ state: 'waiting_operator' }), 'Hi'))

    expect(events).toEqual([expect.objectContaining({ outcome: 'forwarded' })])
    expect(store.log).toEqual(['user:Hi', 'touch'])
  })

  it('reopens a resolved conversation with the assistant', async () => {
    const { service, store } = setup()

    await collect(service.run(conversation({ state: 'resolved' }), 'Again'))

    expect(store.completed[0]).toMatchObject({ state: 'bot' })
  })

  it('sends the assistant the conversation, its history, the message and the abort signal', async () => {
    const inputs: Parameters<SupportResponder['respond']>[0][] = []
    const responder: SupportResponder = {
      async *respond(input) {
        inputs.push(input)
        yield await Promise.resolve(DONE)
      },
    }
    const { service } = setup({ responder })
    const { signal } = new AbortController()

    await collect(service.run(conversation(), 'Hello', signal))

    expect(inputs).toEqual([
      { conversation: { ...conversation(), history: [] }, message: 'Hello', signal },
    ])
  })

  it('saves neither an empty answer nor a ticket when the assistant keeps the conversation', async () => {
    const { service, store } = setup({
      responder: scriptedResponder([{ type: 'state', state: 'resolved' }, DONE]),
    })

    await collect(service.run(conversation(), 'Thanks, solved'))

    expect(store.completed).toStrictEqual([
      { outcome: 'answered', citations: [], state: 'resolved', usage: USAGE },
    ])
  })

  it('opens a ticket with a default reason when the assistant gives none', async () => {
    const { service, store } = setup({
      responder: scriptedResponder([{ type: 'state', state: 'waiting_operator' }, DONE]),
    })

    await collect(service.run(conversation(), 'Human please'))

    expect(store.completed[0]).toMatchObject({ ticketReason: 'handed off' })
  })

  it('hands off once the conversation has spent exactly its token allowance', async () => {
    const { service, store } = setup()

    const events = await collect(
      service.run(conversation({ inputTokens: 600, outputTokens: 400 }), 'One more'),
    )

    expect(store.completed).toStrictEqual([
      {
        assistantText: 'An operator will reply here.',
        outcome: 'handed-off',
        citations: [],
        state: 'waiting_operator',
        usage: { inputTokens: 0, outputTokens: 0 },
        ticketReason: 'conversation_limit',
      },
    ])
    expect(events.at(-1)).toStrictEqual({
      type: 'done',
      outcome: 'handed-off',
      grounded: false,
      usage: { inputTokens: 0, outputTokens: 0 },
    })
  })

  it('lets a conversation just under its allowance reach the assistant', async () => {
    const { service, store } = setup()

    await collect(service.run(conversation({ inputTokens: 600, outputTokens: 399 }), 'One more'))

    expect(store.completed[0]).toMatchObject({ assistantText: 'Hi.', state: 'bot' })
  })
})
