import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSupportModels } from './create-support-models.js'

/** Records the headers of every provider request and answers each with a 400 error. */
function stubFetch(): Headers[] {
  const requests: Headers[] = []
  vi.stubGlobal('fetch', async (_url: unknown, init?: RequestInit) => {
    requests.push(new Headers(init?.headers))
    return new Response(
      JSON.stringify({ error: { type: 'invalid_request_error', message: 'stub' } }),
      { status: 400, headers: { 'content-type': 'application/json' } },
    )
  })
  return requests
}

const swallow = async (work: () => Promise<unknown>): Promise<void> => {
  await work().catch(() => undefined)
}

describe('createSupportModels API keys', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('calls Anthropic chat models with the Anthropic key', async () => {
    const requests = stubFetch()
    const models = createSupportModels({ anthropicApiKey: 'anthropic-test-key' })
    const chat = models.chatModel('anthropic:claude-haiku-5-5')

    await swallow(async () => {
      const step = chat.step({
        system: 'You are support.',
        messages: [{ role: 'user', content: 'Hi' }],
        tools: [],
        toolChoice: 'auto',
      })
      for await (const _event of step) {
        // drain
      }
    })

    expect(requests[0]?.get('x-api-key')).toBe('anthropic-test-key')
  })

  it('calls OpenAI embedding models with the OpenAI key', async () => {
    const requests = stubFetch()
    const models = createSupportModels({ openaiApiKey: 'openai-test-key' })

    await swallow(() => models.embedder('openai:text-embedding-3-small').embed(['a']))

    expect(requests[0]?.get('authorization')).toBe('Bearer openai-test-key')
  })
})
