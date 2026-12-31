import type { ProfileFacts, ReleaseFacts } from '@modules/promotion/plans/generation'

/** One synthetic release with its artist's profile, and what makes it worth testing. */
export interface EvalFixture {
  id: string
  covers: string
  release: ReleaseFacts
  profile: ProfileFacts
}

/** A set of models under comparison, as `provider:model` ids. */
export interface Candidate {
  name: string
  plan: string
  copy: string
  translate: string
}

export const EVAL_TASKS = ['plan', 'copy', 'uk', 'pl'] as const
export type EvalTask = (typeof EVAL_TASKS)[number]

/** What one task produced after the production checks (schema, grounding, glossary). */
export interface TaskResult {
  task: EvalTask
  accepted: boolean
  /** Accepted without the one regeneration production allows. */
  firstTry: boolean
  /** Readable output for the judge and the report; empty when rejected. */
  text: string
  costMicroUsd: number
}

/** 1 (unusable) to 5 (publish as is); null when the task produced nothing to judge. */
export type JudgeScores = Record<EvalTask, number | null>

/** Why the judge gave each score, in one sentence; absent from runs before 2026-12-30. */
export type JudgeReasons = Record<EvalTask, string | null>

export interface FixtureRun {
  candidate: string
  fixtureId: string
  tasks: TaskResult[]
  scores: JudgeScores
  reasons?: JudgeReasons
}
