import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { Logger } from '@nestjs/common'
import { collect, conversation, FakeBudget, FakeTurnStore } from './__tests__/support-turn.fakes'
import type { SupportResponder } from './support-responder'
import { SupportTurnService } from './support-turn.service'

class ProviderOverloaded extends Error {
  override name = 'ProviderOverloaded'
}

/** A responder whose stream fails before any output. */
function failingWith(error: unknown, onRespond: () => void = () => undefined): SupportResponder {
  return {
    respond: () => {
      onRespond()
      return {
        [Symbol.asyncIterator]: () => ({ next: () => Promise.reject(error) }),
      }
    },
  }
}

function setup(responder: SupportResponder) {
  const store = new FakeTurnStore()
  const service = new SupportTurnService({
    store,
    budget: new FakeBudget(),
    responder,
    handoffText: () => Promise.resolve('An operator will reply here.'),
    conversationTokenCap: 1_000,
  })
  return { service, store }
}

const silenceWarnings = () =>
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)

describe('SupportTurnService when the model call fails', () => {
  let warn: ReturnType<typeof silenceWarnings>

  beforeEach(() => {
    warn = silenceWarnings()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('logs the conversation and the error name, never the message text', async () => {
    const { service } = setup(failingWith(new ProviderOverloaded('secret detail')))

    await collect(service.run(conversation({ id: 'c42' }), 'my private question'))

    expect(warn).toHaveBeenCalledTimes(1)
    const [line] = warn.mock.calls[0] ?? []
    expect(line).toEqual(expect.stringContaining('c42'))
    expect(line).toEqual(expect.stringContaining('ProviderOverloaded'))
    expect(line).not.toEqual(expect.stringContaining('my private question'))
    expect(line).not.toEqual(expect.stringContaining('secret detail'))
  })

  it('logs an unknown error for a thrown non-error value', async () => {
    const { service } = setup(failingWith('boom'))

    await collect(service.run(conversation(), 'Hello'))

    expect(warn.mock.calls[0]?.[0]).toEqual(expect.stringContaining('unknown error'))
  })

  it('stops without a handoff when the client went away', async () => {
    const controller = new AbortController()
    const { service, store } = setup(failingWith(new Error('aborted'), () => controller.abort()))

    const events = await collect(service.run(conversation(), 'Hello', controller.signal))

    expect(events).toEqual([])
    expect(store.completed).toEqual([])
  })
})
