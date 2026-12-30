import { costMicroUsd } from '@modules/promotion/ai/pricing'
import type { AiCallRecord, AiUsageService } from '@modules/promotion/usage/ai-usage.service'

export class EvalBudgetError extends Error {
  constructor(spentMicroUsd: number, capMicroUsd: number) {
    super(`Stopped at the budget: $${spentMicroUsd / 1e6} spent, cap $${capMicroUsd / 1e6}`)
    this.name = 'EvalBudgetError'
  }
}

/** Stands in for `AiUsageService`: keeps every call in memory and enforces the spending cap. */
export class UsageLedger {
  readonly calls: AiCallRecord[] = []

  /** `spentMicroUsd` starts at what an interrupted run already cost, so the cap covers both. */
  constructor(
    private readonly capMicroUsd: number,
    public spentMicroUsd = 0,
  ) {}

  record(call: AiCallRecord): Promise<number> {
    const cost = costMicroUsd(call.model, call.usage)
    this.calls.push(call)
    this.spentMicroUsd += cost
    return Promise.resolve(cost)
  }

  /** `reserve` is the most the next task may cost, so the cap holds before the call is made. */
  assertRoomFor(reserveMicroUsd: number) {
    if (this.spentMicroUsd + reserveMicroUsd > this.capMicroUsd) {
      throw new EvalBudgetError(this.spentMicroUsd, this.capMicroUsd)
    }
  }

  /** The generator only calls `record`; the Prisma-backed members are never reached. */
  asUsageService(): AiUsageService {
    return this as unknown as AiUsageService
  }
}
