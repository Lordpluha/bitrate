import { createSupportModels } from '@bitrate/support-core/ai-sdk'
import type { KnowledgeConfig } from './knowledge-config.js'

/** `embed` for the ingest, resolved from `SUPPORT_EMBED_MODEL` on first use. */
export function createKnowledgeEmbedder(config: KnowledgeConfig) {
  return (texts: readonly string[]): Promise<number[][]> => {
    const embedder = createSupportModels({ openaiApiKey: config.openaiApiKey }).embedder(
      config.embedModel,
    )
    return embedder.embed(texts)
  }
}
