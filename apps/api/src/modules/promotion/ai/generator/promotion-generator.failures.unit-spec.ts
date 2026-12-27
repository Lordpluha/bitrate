import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { MockLanguageModelV4 } from 'ai/test'
import { z } from 'zod'
import type { AiCallRecord, AiUsageService } from '../../usage/ai-usage.service'
import { parseModelRef } from '../routing'
import { PromotionModelUnavailableError, PromotionOutputRejectedError } from './generation-errors'
import { PromotionGenerator } from './promotion-generator.service'
import type { PromotionModels } from './promotion-models'

const usage = {
  inputTokens: { total: 100, noCache: 100, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 20, text: 20, reasoning: undefined },
}
/** A model that answers each call with the next text in `answers`, or throws for an Error. */
const scripted = (...answers: Array<string | Error>) => {
  let call = 0
  return new MockLanguageModelV4({
    doGenerate: () => {
      const answer = answers[Math.min(call++, answers.length - 1)]
      if (answer instanceof Error) return Promise.reject(answer)
      return Promise.resolve({
        content: [{ type: 'text' as const, text: answer ?? '' }],
        finishReason: { unified: 'stop' as const, raw: undefined },
        usage,
        warnings: [],
      })
    },
  })
}

const PRIMARY = parseModelRef('anthropic:claude-sonnet-5-5')
const schema = z.object({ caption: z.string() })
const request = {
  artistId: 'artist-1',
  task: 'copy' as const,
  schema,
  system: 'Write one caption.',
  prompt: 'Release: Afterglow, Sep 26.',
  facts: ['Release: Afterglow, Sep 26'],
  textOf: (output: z.infer<typeof schema>) => output.caption,
}
const caption = (text: string) => JSON.stringify({ caption: text })
const promptOf = (model: MockLanguageModelV4, call: number) =>
  JSON.stringify(model.doGenerateCalls[call]?.prompt)

describe('PromotionGenerator failures', () => {
  let records: AiCallRecord[]
  let usageService: AiUsageService

  beforeEach(() => {
    records = []
    usageService = {
      record: jest.fn((record: AiCallRecord) => {
        records.push(record)
        return Promise.resolve(1)
      }),
    } as unknown as AiUsageService
  })

  const generator = (model: MockLanguageModelV4) => {
    const route = { primary: PRIMARY, fallback: null }
    const models: PromotionModels = {
      routes: { plan: route, copy: route, translate: route, check: route },
      languageModel: () => model,
    }
    return new PromotionGenerator(models, usageService)
  }
  const outcomes = () => records.map((r) => r.outcome)

  it('reports every task unavailable while promotion AI is off', async () => {
    await expect(new PromotionGenerator(null, usageService).generate(request)).rejects.toThrow(
      PromotionModelUnavailableError,
    )
    expect(records).toEqual([])
  })

  it('sends the plain prompt on the first attempt', async () => {
    const model = scripted(caption('Afterglow arrives.'))
    await generator(model).generate(request)
    expect(promptOf(model, 0)).toContain('Release: Afterglow, Sep 26.')
    expect(promptOf(model, 0)).not.toContain('previous answer')
  })

  it('adds no correction after an output that failed its schema', async () => {
    const model = scripted('not json at all', caption('Afterglow arrives.'))
    await generator(model).generate(request)
    expect(promptOf(model, 1)).not.toContain('previous answer')
  })

  it('rejects JSON of the wrong shape as a schema failure', async () => {
    const model = scripted(JSON.stringify({ title: 'Afterglow' }), caption('Afterglow arrives.'))
    const result = await generator(model).generate(request)
    expect(result.output).toEqual({ caption: 'Afterglow arrives.' })
    expect(outcomes()).toEqual(['REJECTED_SCHEMA', 'SUCCEEDED'])
  })

  it('gives up with no claims after two schema failures', async () => {
    const model = scripted('not json at all')
    const error = await generator(model)
      .generate(request)
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(PromotionOutputRejectedError)
    expect((error as PromotionOutputRejectedError).claims).toEqual([])
    expect(outcomes()).toEqual(['REJECTED_SCHEMA', 'REJECTED_SCHEMA'])
  })

  it('records a provider failure with zero usage and keeps the provider error as the cause', async () => {
    const overloaded = new Error('overloaded')
    const error = await generator(scripted(overloaded))
      .generate(request)
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(PromotionModelUnavailableError)
    expect((error as Error).cause).toBeInstanceOf(Error)
    expect(((error as Error).cause as Error).message).toContain('overloaded')
    expect(records[0]?.outcome).toBe('FAILED')
    expect(records[0]?.usage).toEqual({ inputTokens: 0, cachedInputTokens: 0, outputTokens: 0 })
  })
})
