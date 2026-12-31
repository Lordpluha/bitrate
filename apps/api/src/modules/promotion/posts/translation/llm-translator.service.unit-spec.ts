import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { GenerationRequest, GenerationResult, PromotionGenerator } from '../../ai/generator'
import { buildTranslationRequest, TRANSLATION_SYSTEM_PROMPT } from './build-translation-request'
import { LlmTranslator } from './llm-translator.service'
import type { TranslationRequest } from './translator'

interface TranslationOutput {
  text: string
}

type Generate = (
  request: GenerationRequest<TranslationOutput>,
) => Promise<GenerationResult<TranslationOutput>>

const REQUEST: TranslationRequest = {
  artistId: 'a0000000-0000-7000-8000-000000000001',
  source: 'Afterglow is out. #afterglow',
  language: 'uk',
  terms: ['Afterglow', '#afterglow'],
  voiceForm: 'FEMININE',
}

describe('LlmTranslator', () => {
  let generate: jest.Mock<Generate>
  let translator: LlmTranslator

  beforeEach(() => {
    generate = jest.fn<Generate>()
    generate.mockResolvedValue({
      output: { text: 'Afterglow вже вийшов. #afterglow' },
      model: 'anthropic:test',
    })
    translator = new LlmTranslator({ generate } as unknown as PromotionGenerator)
  })

  const sentRequest = async (): Promise<GenerationRequest<TranslationOutput>> => {
    await translator.translate(REQUEST)
    const call = generate.mock.calls[0]
    if (!call) throw new Error('generate was not called')
    return call[0]
  }

  it('returns the translated text and the model that made it', async () => {
    await expect(translator.translate(REQUEST)).resolves.toEqual({
      text: 'Afterglow вже вийшов. #afterglow',
      model: 'anthropic:test',
    })
  })

  it('runs the translate task for the artist with the translation prompt', async () => {
    const request = await sentRequest()
    const expected = buildTranslationRequest(
      REQUEST.source,
      REQUEST.language,
      REQUEST.terms,
      REQUEST.voiceForm,
    )
    expect(request.artistId).toBe(REQUEST.artistId)
    expect(request.task).toBe('translate')
    expect(request.system).toBe(TRANSLATION_SYSTEM_PROMPT)
    expect(request.prompt).toBe(expected.prompt)
    expect(request.facts).toEqual(expected.facts)
  })

  it('accepts only output with non-empty text', async () => {
    const { schema } = await sentRequest()
    expect(schema.safeParse({ text: 'Готово' }).success).toBe(true)
    expect(schema.safeParse({ text: '' }).success).toBe(false)
    expect(schema.safeParse({}).success).toBe(false)
  })

  it('grounds the output text and reports dropped glossary terms', async () => {
    const request = await sentRequest()
    expect(request.textOf({ text: 'Переклад' })).toBe('Переклад')
    expect(request.check?.({ text: 'Afterglow вийшов' })).toEqual([
      { kind: 'term', value: '#afterglow' },
    ])
    expect(request.check?.({ text: 'Afterglow #afterglow' })).toEqual([])
  })
})
