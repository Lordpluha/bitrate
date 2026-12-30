/**
 * Entry of `pnpm --filter @bitrate/support-service support:eval` (see `runKnowledgeEval`). Retrieval only,
 * in memory: it needs `OPENAI_API_KEY` for the embedding model but neither Qdrant nor the chat
 * model. Exits with 1 when the set does not pass.
 */
import { fileURLToPath } from 'node:url'
import { createSupportModels } from '@bitrate/support-core/ai-sdk'
import { runKnowledgeEval } from './knowledge-eval.js'

runKnowledgeEval({
  env: process.env,
  questionsPath: fileURLToPath(new URL('knowledge-eval-questions.json', import.meta.url)),
  createEmbedder: (openaiApiKey, model) => createSupportModels({ openaiApiKey }).embedder(model),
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
