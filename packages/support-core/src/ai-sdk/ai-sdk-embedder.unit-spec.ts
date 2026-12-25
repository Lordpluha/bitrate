import { MockEmbeddingModelV4 } from 'ai/test'
import { describe, expect, it } from 'vitest'
import { aiSdkEmbedder } from './ai-sdk-embedder.js'
import { SupportModelError } from './support-model-error.js'

const okModel = () =>
  new MockEmbeddingModelV4({
    doEmbed: async ({ values }) => ({ embeddings: values.map(() => [1]), warnings: [] }),
  })

describe('aiSdkEmbedder failures and cancellation', () => {
  it('passes the caller’s abort signal to the provider', async () => {
    const model = okModel()
    const controller = new AbortController()

    await aiSdkEmbedder(model, 'mock:embed').embed(['a'], controller.signal)

    expect(model.doEmbedCalls[0]?.abortSignal).toBe(controller.signal)
  })

  it('wraps a provider failure in a SupportModelError that keeps the cause', async () => {
    const model = new MockEmbeddingModelV4({
      doEmbed: async () => {
        throw new Error('quota exceeded')
      },
    })

    const failure = await aiSdkEmbedder(model, 'mock:embed')
      .embed(['a'])
      .then(
        () => undefined,
        (error: unknown) => error,
      )

    expect(failure).toBeInstanceOf(SupportModelError)
    expect(failure instanceof SupportModelError ? failure.cause : undefined).toBeDefined()
  })
})
