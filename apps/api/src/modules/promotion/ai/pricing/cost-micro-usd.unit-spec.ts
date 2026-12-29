import { describe, expect, it } from '@jest/globals'
import { parseModelRef } from '../routing'
import { costMicroUsd } from './cost-micro-usd'

describe('costMicroUsd', () => {
  it('prices full-rate, cached and output tokens separately', () => {
    // 1,000 × $2/M + 10,000 × $0.10/M + 500 × $10/M = $0.002 + $0.001 + $0.005
    expect(
      costMicroUsd(parseModelRef('anthropic:claude-sonnet-5-5'), {
        inputTokens: 1_000,
        cachedInputTokens: 10_000,
        outputTokens: 500,
      }),
    ).toBe(8_000)
  })

  it('rounds a fraction of a micro-dollar up', () => {
    expect(
      costMicroUsd(parseModelRef('anthropic:claude-haiku-5-5'), {
        inputTokens: 1,
        cachedInputTokens: 0,
        outputTokens: 0,
      }),
    ).toBe(1)
  })

  it.each([
    ['anthropic:claude-opus-5-5', 4_000 + 2_000 + 200_000],
    ['mistral:mistral-large-4', 700 + 700 + 21_000],
    ['mistral:mistral-small-4', 150 + 150 + 6_000],
  ])('prices %s from its own price list entry', (id, expected) => {
    expect(
      costMicroUsd(parseModelRef(id), {
        inputTokens: 1_000,
        cachedInputTokens: 10_000,
        outputTokens: 10_000,
      }),
    ).toBe(expected)
  })

  it('refuses to price a model that has no price', () => {
    expect(() =>
      costMicroUsd(parseModelRef('mistral:mistral-medium-9'), {
        inputTokens: 1,
        cachedInputTokens: 0,
        outputTokens: 0,
      }),
    ).toThrow('No price for model "mistral:mistral-medium-9"')
  })
})
