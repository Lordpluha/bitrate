import type { Candidate } from './eval-types'

const OPUS = 'anthropic:claude-opus-5-5'
const SONNET = 'anthropic:claude-sonnet-5-5'
const HAIKU = 'anthropic:claude-haiku-5-5'

/** `current` mirrors the defaults in `env.schema.ts`; the others ask if they are worth it. */
export const CANDIDATES: readonly Candidate[] = [
  { name: 'current', plan: SONNET, copy: SONNET, translate: HAIKU },
  { name: 'cheaper', plan: HAIKU, copy: HAIKU, translate: HAIKU },
  { name: 'stronger', plan: OPUS, copy: OPUS, translate: SONNET },
]

/** Scores every candidate. It is also in `stronger`, so read that row's scores with care. */
export const JUDGE_MODEL = OPUS
