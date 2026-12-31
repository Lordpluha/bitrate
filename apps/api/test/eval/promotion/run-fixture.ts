import {
  type GenerationRequest,
  PromotionGenerator,
  type PromotionModels,
  PromotionOutputRejectedError,
} from '@modules/promotion/ai/generator'
import { copyTask, planTask, translationTask } from './build-tasks'
import { candidateTaskCeiling, judgeCeiling } from './estimate-cost'
import {
  type Candidate,
  EVAL_TASKS,
  type EvalFixture,
  type EvalTask,
  type FixtureRun,
  type TaskResult,
} from './eval-types'
import { judgeTask } from './judge-fixture'
import type { UsageLedger } from './usage-ledger'

interface RunInput {
  candidate: Candidate
  fixture: EvalFixture
  models: PromotionModels
  judgeModel: string
  ledger: UsageLedger
  /** The tasks to run; the others are left out and get no score. */
  only?: readonly EvalTask[]
}

/**
 * Runs one candidate on one fixture through the production generator (same prompts, checks and
 * single regeneration), then asks the judge. A rejected output is a result; a provider failure
 * is not, so it is thrown and ends the run instead of counting against a model.
 */
export async function runFixture(input: RunInput): Promise<FixtureRun> {
  const { candidate, fixture, models, judgeModel, ledger, only = EVAL_TASKS } = input
  const generator = new PromotionGenerator(models, ledger.asUsageService())

  const attempt = async <T>(task: EvalTask, request: GenerationRequest<T>): Promise<TaskResult> => {
    ledger.assertRoomFor(candidateTaskCeiling(candidate, fixture, task))
    const callsBefore = ledger.calls.length
    const spentBefore = ledger.spentMicroUsd
    const settle = (accepted: boolean, text: string): TaskResult => ({
      task,
      accepted,
      firstTry: accepted && ledger.calls.length === callsBefore + 1,
      text,
      costMicroUsd: ledger.spentMicroUsd - spentBefore,
    })
    try {
      const { output } = await generator.generate(request)
      return settle(true, request.textOf(output))
    } catch (error: unknown) {
      if (error instanceof PromotionOutputRejectedError) return settle(false, '')
      throw error
    }
  }

  const attempts: Record<EvalTask, () => Promise<TaskResult>> = {
    plan: () => attempt('plan', planTask(fixture)),
    copy: () => attempt('copy', copyTask(fixture)),
    uk: () => attempt('uk', translationTask(fixture, 'uk')),
    pl: () => attempt('pl', translationTask(fixture, 'pl')),
  }
  const tasks: TaskResult[] = []
  for (const task of only) tasks.push(await attempts[task]())

  const judging = judgeTask(fixture, tasks)
  ledger.assertRoomFor(judgeCeiling(judgeModel, judging.system.length + judging.prompt.length))
  const judged = await generator
    .generate(judging)
    .then(({ output }) => output)
    .catch((error: unknown) => {
      // An unreadable verdict leaves the drafts unscored; it must not lose the paid run.
      if (error instanceof PromotionOutputRejectedError) return null
      throw error
    })
  const scoreOf = (task: EvalTask) =>
    tasks.some((t) => t.task === task && t.accepted) ? (judged?.[task] ?? null) : null
  return {
    candidate: candidate.name,
    fixtureId: fixture.id,
    tasks,
    scores: {
      plan: scoreOf('plan'),
      copy: scoreOf('copy'),
      uk: scoreOf('uk'),
      pl: scoreOf('pl'),
    },
    ...(judged && { reasons: judged.reasons }),
  }
}
