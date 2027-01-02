import type { GenerationRequest } from '@modules/promotion/ai/generator'
import { costMicroUsd } from '@modules/promotion/ai/pricing'
import { parseModelRef } from '@modules/promotion/ai/routing'
import { copyTask, planTask, translationTask } from './build-tasks'
import type { Candidate, EvalFixture, EvalTask } from './eval-types'

/** Low on purpose, so token counts err high; Cyrillic text needs more tokens per character. */
const CHARS_PER_TOKEN = 2.5
/** The JSON schema and message framing the SDK adds to a request. */
const OVERHEAD_TOKENS = 800
/** Generous output sizes per task, including any reasoning the provider bills as output. */
const OUTPUT_TOKENS: Record<EvalTask | 'judge', number> = {
  plan: 4_000,
  copy: 2_000,
  uk: 1_000,
  pl: 1_000,
  judge: 1_500,
}
/** Production allows one regeneration, so a task may be billed twice. */
const MAX_ATTEMPTS = 2

/** The most one task should cost: both attempts, at the generous sizes above. */
export function taskCeilingMicroUsd(model: string, promptChars: number, outputTokens: number) {
  const usage = {
    inputTokens: Math.ceil(promptChars / CHARS_PER_TOKEN) + OVERHEAD_TOKENS,
    cachedInputTokens: 0,
    outputTokens,
  }
  return MAX_ATTEMPTS * costMicroUsd(parseModelRef(model), usage)
}

const chars = (request: Pick<GenerationRequest<never>, 'system' | 'prompt'>) =>
  request.system.length + request.prompt.length

export function candidateTaskCeiling(candidate: Candidate, fixture: EvalFixture, task: EvalTask) {
  if (task === 'plan') {
    return taskCeilingMicroUsd(candidate.plan, chars(planTask(fixture)), OUTPUT_TOKENS.plan)
  }
  if (task === 'copy') {
    return taskCeilingMicroUsd(candidate.copy, chars(copyTask(fixture)), OUTPUT_TOKENS.copy)
  }
  return taskCeilingMicroUsd(
    candidate.translate,
    chars(translationTask(fixture, task)),
    OUTPUT_TOKENS[task],
  )
}

export const judgeCeiling = (model: string, promptChars: number) =>
  taskCeilingMicroUsd(model, promptChars, OUTPUT_TOKENS.judge)
