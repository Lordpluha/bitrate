import { describe, expect, it } from '@jest/globals'
import { modelPrice } from './model-prices'

describe('modelPrice', () => {
  it('prices known models from the list', () => {
    expect(modelPrice('anthropic:claude-haiku-5-5')).toEqual({ input: 0.1, output: 0.5 })
    expect(modelPrice('anthropic:claude-sonnet-5-5')).toEqual({ input: 2, output: 10 })
  })

  it('prices an unknown model like Sonnet 5.5', () => {
    expect(modelPrice('openai:unknown')).toEqual({ input: 2, output: 10 })
  })
})
