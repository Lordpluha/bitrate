import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { PrismaSupportBudget } from './prisma-support-budget.js'

class MemorySpend {
  readonly values = new Map<string, number>()

  readonly prisma = {
    supportSpend: {
      findUnique: ({ where }: { where: { month: string } }) => {
        const microUsd = this.values.get(where.month)
        return Promise.resolve(
          microUsd === undefined ? null : { month: where.month, microUsd: BigInt(microUsd) },
        )
      },
      upsert: ({ create }: { create: { month: string; microUsd: number } }) => {
        this.values.set(create.month, (this.values.get(create.month) ?? 0) + create.microUsd)
        return Promise.resolve()
      },
    },
  } as unknown as PrismaService
}

const november = () => new Date('2026-11-23T10:00:00Z')

describe('PrismaSupportBudget', () => {
  it('records the cost of a turn in this month’s micro-dollars', async () => {
    const spend = new MemorySpend()
    const budget = new PrismaSupportBudget(spend.prisma, 'anthropic:claude-haiku-5-5', 10, november)

    await budget.record({ inputTokens: 5_000, outputTokens: 600 })

    // Haiku 5.5: $0.10 / $0.50 per million tokens = 0.1 / 0.5 micro-dollars per token.
    expect(spend.values.get('2026-11')).toBe(800)
  })

  it('prices prompt-cache reads and writes at their own rates', async () => {
    const spend = new MemorySpend()
    const budget = new PrismaSupportBudget(spend.prisma, 'anthropic:claude-haiku-5-5', 10, november)

    await budget.record({
      inputTokens: 10_000,
      outputTokens: 0,
      cacheReadTokens: 6_000,
      cacheWriteTokens: 2_000,
    })

    // 2,000 uncached × 0.1 + 2,000 written × 0.125 + 6,000 read × 0.01 micro-dollars.
    expect(spend.values.get('2026-11')).toBe(510)
  })

  it('refuses once the month’s spend reaches the budget', async () => {
    const spend = new MemorySpend()
    const budget = new PrismaSupportBudget(
      spend.prisma,
      'anthropic:claude-haiku-5-5',
      0.001,
      november,
    )

    expect(await budget.canSpend()).toBe(true)
    await budget.record({ inputTokens: 5_000, outputTokens: 1_000 }) // 1,000 micro-dollars
    expect(await budget.canSpend()).toBe(false)
  })

  it('starts every month from zero', async () => {
    const spend = new MemorySpend()
    spend.values.set('2026-10', 99_000_000)
    const budget = new PrismaSupportBudget(spend.prisma, 'anthropic:claude-haiku-5-5', 10, november)

    expect(await budget.canSpend()).toBe(true)
  })

  it('prices an unknown model conservatively, never as free', async () => {
    const spend = new MemorySpend()
    const budget = new PrismaSupportBudget(spend.prisma, 'openai:some-new-model', 10, november)

    await budget.record({ inputTokens: 1_000, outputTokens: 1_000 })

    expect(spend.values.get('2026-11')).toBe(12_000)
  })

  it('still allows spending while the month is under budget', async () => {
    const spend = new MemorySpend()
    spend.values.set('2026-11', 5_000_000) // $5 of $10
    const budget = new PrismaSupportBudget(spend.prisma, 'anthropic:claude-haiku-5-5', 10, november)

    expect(await budget.canSpend()).toBe(true)
  })

  it('records nothing for a turn that used no tokens', async () => {
    const spend = new MemorySpend()
    const budget = new PrismaSupportBudget(spend.prisma, 'anthropic:claude-haiku-5-5', 10, november)

    await budget.record({ inputTokens: 0, outputTokens: 0 })

    expect(spend.values.size).toBe(0)
  })

  describe('without an injected clock', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('books spend under the current UTC month', async () => {
      vi.useFakeTimers({ now: new Date('2027-02-14T12:00:00Z') })
      const spend = new MemorySpend()
      const budget = new PrismaSupportBudget(spend.prisma, 'anthropic:claude-haiku-5-5', 10)

      await budget.record({ inputTokens: 5_000, outputTokens: 600 })

      expect(spend.values.get('2027-02')).toBe(800)
    })
  })
})
