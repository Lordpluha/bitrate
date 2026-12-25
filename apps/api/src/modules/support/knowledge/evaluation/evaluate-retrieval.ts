import type {
  Audience,
  Embedder,
  KnowledgeChunk,
  KnowledgeHit,
  KnowledgeIndex,
  KnowledgeQuery,
  Locale,
  SupportAgentPolicy,
} from '@bitrate/support-core'
import { loadSupportCore } from '../load-support-core'

/** Share of answerable questions that must find their article for the evaluation to pass. */
export const REQUIRED_HIT_RATE = 0.9

/** One question of the evaluation set. `expect: null` marks one that must find nothing. */
export interface EvalQuestion {
  question: string
  audience: Audience
  locale: Locale
  expect: string | null
}

/** What one question found: the slugs of the relevant hits, best first. */
export interface EvalOutcome extends EvalQuestion {
  found: string[]
}

export interface RetrievalReport {
  passed: boolean
  /** Answerable questions whose article was among the relevant hits, from 0 to 1. */
  hitRate: number
  /** Answerable questions that did not find their article. */
  misses: EvalOutcome[]
  /** Off-topic questions that found something. */
  leaks: EvalOutcome[]
}

export interface RetrievalEvalInput {
  chunks: readonly KnowledgeChunk[]
  questions: readonly EvalQuestion[]
  embedder: Embedder
  /** Defaults to the assistant's `DEFAULT_POLICY`. */
  policy?: SupportAgentPolicy
}

/**
 * Runs every question through the assistant's own retrieval (`searchKnowledge`) over an
 * in-memory index of the chunks: no Qdrant and no chat model. Chunks and questions are
 * embedded in one batch each, so a run costs two embedding requests.
 */
export async function evaluateRetrieval(input: RetrievalEvalInput): Promise<RetrievalReport> {
  const core = await loadSupportCore()
  const { chunks, questions, embedder } = input
  const policy = input.policy ?? core.DEFAULT_POLICY

  const chunkVectors = await embedder.embed(chunks.map((chunk) => chunk.text))
  const questionTexts = questions.map((entry) => entry.question)
  const questionVectors = await embedder.embed(questionTexts)
  const index = new CosineIndex(
    chunks.map((chunk, at) => ({ chunk, vector: vectorAt(chunkVectors, at) })),
  )
  const slugOf = new Map(chunks.map((chunk) => [chunk.id, chunk.slug]))
  // searchKnowledge embeds the query itself: answer with the vector embedded above.
  const lookup: Embedder = {
    provider: embedder.provider,
    modelId: embedder.modelId,
    embed: async (texts) =>
      texts.map((text) => vectorAt(questionVectors, questionTexts.indexOf(text))),
  }

  const outcomes: EvalOutcome[] = []
  for (const entry of questions) {
    const hits = await core.searchKnowledge(
      { embedder: lookup, index, policy },
      entry.question,
      entry,
    )
    const found = unique(hits.map((hit) => slugOf.get(hit.chunkId) ?? hit.chunkId))
    outcomes.push({ ...entry, found })
  }

  const answerable = outcomes.filter((outcome) => outcome.expect !== null)
  const misses = answerable.filter((outcome) => !outcome.found.includes(outcome.expect ?? ''))
  const leaks = outcomes.filter((outcome) => outcome.expect === null && outcome.found.length > 0)
  const hitRate =
    answerable.length === 0 ? 1 : (answerable.length - misses.length) / answerable.length
  return { passed: hitRate >= REQUIRED_HIT_RATE && leaks.length === 0, hitRate, misses, leaks }
}

function vectorAt(vectors: readonly number[][], at: number): number[] {
  const vector = vectors[at]
  if (!vector) throw new Error(`The embedder returned no vector for input ${at}`)
  return vector
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)]
}

interface IndexedChunk {
  chunk: KnowledgeChunk
  vector: readonly number[]
}

/** The Qdrant index's filters and cosine score (ADR-0075), over vectors held in memory. */
class CosineIndex implements KnowledgeIndex {
  constructor(private readonly entries: readonly IndexedChunk[]) {}

  search(query: KnowledgeQuery): Promise<KnowledgeHit[]> {
    const hits = this.entries
      .filter(({ chunk }) => query.audiences.includes(chunk.audience))
      .filter(({ chunk }) => query.locale === undefined || chunk.locale === query.locale)
      .map(({ chunk, vector }) => ({
        chunkId: chunk.id,
        title: chunk.title,
        text: chunk.text,
        score: cosine(query.vector, vector),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, query.limit)
    return Promise.resolve(hits)
  }
}

function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0
  let normA = 0
  let normB = 0
  for (const [at, x] of a.entries()) {
    const y = b[at] ?? 0
    dot += x * y
    normA += x * x
    normB += y * y
  }
  return normA === 0 || normB === 0 ? 0 : dot / Math.sqrt(normA * normB)
}
