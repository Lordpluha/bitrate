import type { LanguageModelV4StreamPart } from '@ai-sdk/provider'
import { convertArrayToReadableStream, MockLanguageModelV4 } from 'ai/test'
import { describe, expect, it } from 'vitest'
import type { ChatStepEvent, ChatStepInput } from '../ports.js'
import { SUPPORT_TOOLS } from '../prompts/support-tools.js'
import { aiSdkChatModel } from './ai-sdk-chat-model.js'
import { SupportModelError } from './support-model-error.js'

const finish: LanguageModelV4StreamPart = {
  type: 'finish',
  usage: {
    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 1, text: 1, reasoning: 0 },
  },
  finishReason: { unified: 'stop', raw: undefined },
}

const input: ChatStepInput = {
  system: 'You are support.',
  messages: [{ role: 'user', content: 'Hi' }],
  tools: SUPPORT_TOOLS,
  toolChoice: 'auto',
}

function mockModel(parts: LanguageModelV4StreamPart[]) {
  return new MockLanguageModelV4({
    provider: 'mock',
    modelId: 'mock-model',
    doStream: async () => ({ stream: convertArrayToReadableStream(parts) }),
  })
}

async function collect(events: AsyncIterable<ChatStepEvent>) {
  const out: ChatStepEvent[] = []
  for await (const event of events) out.push(event)
  return out
}

describe('aiSdkChatModel stream handling', () => {
  it('drops empty text deltas', async () => {
    const model = mockModel([
      { type: 'text-start', id: 't1' },
      { type: 'text-delta', id: 't1', delta: '', providerMetadata: { mock: { empty: true } } },
      { type: 'text-delta', id: 't1', delta: 'Hello' },
      { type: 'text-end', id: 't1' },
      finish,
    ])

    const events = await collect(aiSdkChatModel(model, 'mock:mock-model').step(input))

    expect(events.filter((event) => event.type === 'text-delta')).toEqual([
      { type: 'text-delta', text: 'Hello' },
    ])
  })

  it('lets the caller abort the provider request', async () => {
    const model = mockModel([finish])
    const controller = new AbortController()

    await collect(aiSdkChatModel(model, 'mock:mock-model').step(input, controller.signal))
    const providerSignal = model.doStreamCalls[0]?.abortSignal
    controller.abort()

    expect(providerSignal?.aborted).toBe(true)
  })

  it('keeps the provider error as the cause', async () => {
    const model = mockModel([{ type: 'error', error: new Error('overloaded') }, finish])

    const failure = await collect(aiSdkChatModel(model, 'mock:mock-model').step(input)).then(
      () => undefined,
      (error: unknown) => error,
    )

    expect(failure).toBeInstanceOf(SupportModelError)
    expect(failure instanceof SupportModelError ? failure.cause : undefined).toBeDefined()
  })
})
