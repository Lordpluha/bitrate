import type { TokenUsage } from '@bitrate/support-core'
import type { PrismaService } from '../prisma/prisma.service.js'
import { modelPrice } from './model-prices.js'
import type { SupportBudget } from './support-budget.js'
import { turnCost } from './turn-cost.js'

/**
 * Spend of the support assistant per calendar month (UTC), in whole micro-dollars. Embedding
 * queries cost about a millionth of a dollar each and are not counted.
 */
export class PrismaSupportBudget implements SupportBudget {
  constructor(
    private readonly prisma: Pick<PrismaService, 'supportSpend'>,
    private readonly chatModel: string,
    private readonly monthlyBudgetUsd: number,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async canSpend(): Promise<boolean> {
    const spend = await this.prisma.supportSpend.findUnique({ where: { month: this.month() } })
    return Number(spend?.microUsd ?? 0) < this.monthlyBudgetUsd * 1_000_000
  }

  async record(usage: TokenUsage): Promise<void> {
    const microUsd = Math.ceil(turnCost(usage, modelPrice(this.chatModel)))
    if (microUsd <= 0) return
    const month = this.month()
    await this.prisma.supportSpend.upsert({
      where: { month },
      create: { month, microUsd },
      update: { microUsd: { increment: microUsd } },
    })
  }

  private month(): string {
    return this.now().toISOString().slice(0, 7)
  }
}
