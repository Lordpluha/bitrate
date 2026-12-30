import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Embedder } from '@bitrate/support-core'
import { z } from 'zod'
import { buildKnowledgeChunks } from '../build-knowledge-chunks.js'
import { readKnowledgeFiles } from '../read-knowledge-files.js'
import {
  type EvalOutcome,
  type EvalQuestion,
  evaluateRetrieval,
  REQUIRED_HIT_RATE,
} from './evaluate-retrieval.js'

/** The same defaults as `env.schema.ts`, relative to `apps/support-service`. */
export const DEFAULT_EMBED_MODEL = 'openai:text-embedding-3-small'
export const DEFAULT_KNOWLEDGE_DIR = '../docs/docs'

const questionsSchema = z.array(
  z.object({
    question: z.string().min(1),
    audience: z.enum(['listener', 'artist']),
    locale: z.enum(['en', 'uk', 'pl']),
    expect: z.string().min(1).nullable(),
  }),
)

/** The environment variables the evaluation reads. */
interface KnowledgeEvalEnv {
  OPENAI_API_KEY?: string
  SUPPORT_EMBED_MODEL?: string
  SUPPORT_KNOWLEDGE_DIR?: string
}

export type CreateEvalEmbedder = (openaiApiKey: string, model: string) => Embedder

export interface KnowledgeEvalDeps {
  env: KnowledgeEvalEnv
  /** The JSON question file (`knowledge-eval-questions.json`). */
  questionsPath: string
  createEmbedder: CreateEvalEmbedder
  output: Pick<Console, 'log' | 'error'>
}

/**
 * `pnpm --filter @bitrate/support-service support:eval`: checks that the help articles answer the
 * evaluation questions (specification `apps/docs/docs/specs/support-knowledge.md`,
 * "Evaluation set") and prints the report. Returns the process exit code: 0 when the set
 * passes, 1 when it fails or cannot run.
 */
export async function runKnowledgeEval(deps: KnowledgeEvalDeps): Promise<number> {
  const { env, output } = deps
  const openaiApiKey = env.OPENAI_API_KEY
  if (!openaiApiKey) {
    output.error('OPENAI_API_KEY is not set; the evaluation needs it for the embedding model.')
    return 1
  }
  const embedModel = env.SUPPORT_EMBED_MODEL || DEFAULT_EMBED_MODEL
  const knowledgeDir = resolve(env.SUPPORT_KNOWLEDGE_DIR || DEFAULT_KNOWLEDGE_DIR)

  const questions: EvalQuestion[] = questionsSchema.parse(
    JSON.parse(await readFile(deps.questionsPath, 'utf8')),
  )
  const chunks = buildKnowledgeChunks(await readKnowledgeFiles(knowledgeDir))
  const slugs = new Set(chunks.map((chunk) => chunk.slug))
  const unknown = questions.filter((entry) => entry.expect !== null && !slugs.has(entry.expect))
  if (unknown.length > 0) {
    output.error(
      `Questions expect unknown articles: ${unknown.map((entry) => entry.expect).join(', ')}`,
    )
    return 1
  }

  const embedder = deps.createEmbedder(openaiApiKey, embedModel)
  const report = await evaluateRetrieval({ chunks, questions, embedder })

  const answerable = questions.filter((entry) => entry.expect !== null).length
  output.log(
    `${chunks.length} chunks from ${knowledgeDir}, ${questions.length} questions, model ${embedModel}`,
  )
  output.log(
    `Hit rate ${(report.hitRate * 100).toFixed(1)} % of ${answerable} (required ${REQUIRED_HIT_RATE * 100} %)`,
  )
  for (const miss of report.misses) output.log(`MISS  ${describe(miss)}`)
  for (const leak of report.leaks) output.log(`LEAK  ${describe(leak)}`)
  output.log(report.passed ? 'PASS' : 'FAIL')
  return report.passed ? 0 : 1
}

function describe(outcome: EvalOutcome): string {
  const found = outcome.found.length > 0 ? outcome.found.join(', ') : 'nothing'
  const expected = outcome.expect ?? 'nothing'
  return `[${outcome.audience}/${outcome.locale}] "${outcome.question}": expected ${expected}, found ${found}`
}
