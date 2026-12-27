import { describe, expect, it } from 'vitest'
import { parseModelId } from './parse-model-id.js'
import { SupportModelConfigError } from './support-model-config-error.js'

describe('parseModelId', () => {
  it('splits provider and model at the first colon', () => {
    expect(parseModelId('openai:gpt-5:mini')).toEqual({ provider: 'openai', modelId: 'gpt-5:mini' })
  })

  it('trims whitespace around the model id', () => {
    expect(parseModelId('anthropic: claude-haiku ')).toEqual({
      provider: 'anthropic',
      modelId: 'claude-haiku',
    })
  })

  it.each([
    ['no separator', 'claude-haiku'],
    ['an empty provider', ':claude-haiku'],
    ['an empty model', 'anthropic:'],
    ['a blank model', 'anthropic:   '],
  ])('rejects an id with %s', (_case, id) => {
    expect(() => parseModelId(id)).toThrow(SupportModelConfigError)
  })
})
