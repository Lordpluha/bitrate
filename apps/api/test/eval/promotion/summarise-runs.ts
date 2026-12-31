import { EVAL_TASKS, type EvalTask, type FixtureRun } from './eval-types'

/** The proposed bar for AC-16; the owner confirms or changes it before the paid run. */
export const EVAL_BAR = { accepted: 0.95, meanScore: 4 }

export interface TaskSummary {
  task: EvalTask
  runs: number
  acceptedShare: number
  firstTryShare: number
  /** Null when no draft of this task was judged. */
  meanScore: number | null
  lowestScore: number | null
  meanCostMicroUsd: number
  meetsBar: boolean
}

export interface CandidateSummary {
  candidate: string
  tasks: TaskSummary[]
}

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length

function summariseTask(runs: readonly FixtureRun[], task: EvalTask): TaskSummary {
  const results = runs.flatMap((run) => run.tasks.filter((result) => result.task === task))
  const scores = runs.map((run) => run.scores[task]).filter((score) => score !== null)
  const share = (matches: (result: (typeof results)[number]) => boolean) =>
    results.length === 0 ? 0 : results.filter(matches).length / results.length
  const acceptedShare = share((result) => result.accepted)
  const meanScore = scores.length === 0 ? null : mean(scores)
  return {
    task,
    runs: results.length,
    acceptedShare,
    firstTryShare: share((result) => result.firstTry),
    meanScore,
    lowestScore: scores.length === 0 ? null : Math.min(...scores),
    meanCostMicroUsd: results.length === 0 ? 0 : mean(results.map((r) => r.costMicroUsd)),
    meetsBar:
      acceptedShare >= EVAL_BAR.accepted && meanScore !== null && meanScore >= EVAL_BAR.meanScore,
  }
}

/** One summary per candidate and task, so a cheaper model can win a single task. */
export function summariseRuns(runs: readonly FixtureRun[]): CandidateSummary[] {
  return [...new Set(runs.map((run) => run.candidate))].map((candidate) => ({
    candidate,
    tasks: EVAL_TASKS.map((task) =>
      summariseTask(
        runs.filter((run) => run.candidate === candidate),
        task,
      ),
    ).filter((summary) => summary.runs > 0),
  }))
}
