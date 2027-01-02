/**
 * Entry of `pnpm --filter @bitrate/api support:eval` (see `runKnowledgeEval`). Retrieval only,
 * in memory: it needs `OPENAI_API_KEY` for the embedding model but neither Qdrant nor the chat
 * model. Exits with 1 when the set does not pass.
 */
import { join } from 'node:path'
import { loadSupportModels } from '../load-support-models'
import { runKnowledgeEval } from './knowledge-eval'

runKnowledgeEval({
  env: process.env,
  questionsPath: join(__dirname, 'knowledge-eval-questions.json'),
  createEmbedder: async (openaiApiKey, model) =>
    (await loadSupportModels()).createSupportModels({ openaiApiKey }).embedder(model),
  output: console,
}).then(
  (code) => {
    process.exitCode = code
  },
  (error: unknown) => {
    console.error(error)
    process.exitCode = 1
  },
)
