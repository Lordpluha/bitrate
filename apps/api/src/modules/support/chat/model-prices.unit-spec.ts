import { describe, expect, it } from '@jest/globals'
import { modelPrice } from './model-prices'

describe('modelPrice', () => {
  it('prices known models from the list', () => {
    expect(modelPrice('anthropic:claude-haiku-5-5')).toEqual({
      input: 0.1,
      output: 0.5,
      cacheWrite: 0.125,
      cacheRead: 0.01,
    })
    expect(modelPrice('anthropic:claude-sonnet-5-5')).toEqual({
      input: 2,
      output: 10,
      cacheWrite: 2.5,
      cacheRead: 0.1,
    })
  })

  it('prices an unknown model no cheaper than Sonnet 5.5', () => {
    expect(modelPrice('openai:unknown')).toEqual({
      input: 2,
      output: 10,
      cacheWrite: 2.5,
      cacheRead: 0.2,
    })
  })
})
