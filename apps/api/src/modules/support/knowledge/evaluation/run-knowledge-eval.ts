/**
 * `pnpm --filter @bitrate/api support:eval`: checks that the help articles answer the
 * evaluation questions (specification `apps/docs/docs/specs/support-knowledge.md`,
 * "Evaluation set"). Retrieval only, in memory: it needs `OPENAI_API_KEY` for the embedding
 * model but neither Qdrant nor the chat model. Exits with 1 when the set does not pass.
 */
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { z } from 'zod'
import { buildKnowledgeChunks } from '../build-knowledge-chunks'
import { loadSupportModels } from '../load-support-models'
import { readKnowledgeFiles } from '../read-knowledge-files'
import {
  type EvalOutcome,
  type EvalQuestion,
  evaluateRetrieval,
  REQUIRED_HIT_RATE,
} from './evaluate-retrieval'

/** The same defaults as `env.schema.ts`, relative to `apps/api`. */
const DEFAULT_EMBED_MODEL = 'openai:text-embedding-3-small'
const DEFAULT_KNOWLEDGE_DIR = '../docs/docs'

const questionsSchema = z.array(
  z.object({
    question: z.string().min(1),
    audience: z.enum(['listener', 'artist']),
    locale: z.enum(['en', 'uk', 'pl']),
    expect: z.string().min(1).nullable(),
  }),
)

async function main(): Promise<number> {
  const openaiApiKey = process.env.OPENAI_API_KEY
  if (!openaiApiKey) {
    console.error('OPENAI_API_KEY is not set; the evaluation needs it for the embedding model.')
    return 1
  }
  const embedModel = process.env.SUPPORT_EMBED_MODEL || DEFAULT_EMBED_MODEL
  const knowledgeDir = resolve(process.env.SUPPORT_KNOWLEDGE_DIR || DEFAULT_KNOWLEDGE_DIR)

  const questions: EvalQuestion[] = questionsSchema.parse(
    JSON.parse(await readFile(join(__dirname, 'knowledge-eval-questions.json'), 'utf8')),
  )
  const chunks = await buildKnowledgeChunks(await readKnowledgeFiles(knowledgeDir))
  const slugs = new Set(chunks.map((chunk) => chunk.slug))
  const unknown = questions.filter((entry) => entry.expect !== null && !slugs.has(entry.expect))
  if (unknown.length > 0) {
    console.error(
      `Questions expect unknown articles: ${unknown.map((entry) => entry.expect).join(', ')}`,
    )
    return 1
  }

  const { createSupportModels } = await loadSupportModels()
  const embedder = createSupportModels({ openaiApiKey }).embedder(embedModel)
  const report = await evaluateRetrieval({ chunks, questions, embedder })

  const answerable = questions.filter((entry) => entry.expect !== null).length
  console.log(
    `${chunks.length} chunks from ${knowledgeDir}, ${questions.length} questions, model ${embedModel}`,
  )
  console.log(
    `Hit rate ${(report.hitRate * 100).toFixed(1)} % of ${answerable} (required ${REQUIRED_HIT_RATE * 100} %)`,
  )
  for (const miss of report.misses) console.log(`MISS  ${describe(miss)}`)
  for (const leak of report.leaks) console.log(`LEAK  ${describe(leak)}`)
  console.log(report.passed ? 'PASS' : 'FAIL')
  return report.passed ? 0 : 1
}

function describe(outcome: EvalOutcome): string {
  const found = outcome.found.length > 0 ? outcome.found.join(', ') : 'nothing'
  const expected = outcome.expect ?? 'nothing'
  return `[${outcome.audience}/${outcome.locale}] "${outcome.question}": expected ${expected}, found ${found}`
}

main().then(
  (code) => {
    process.exitCode = code
  },
  (error: unknown) => {
    console.error(error)
    process.exitCode = 1
  },
)
