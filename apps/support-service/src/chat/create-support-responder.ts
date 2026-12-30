import { SupportAgent } from '@bitrate/support-core'
import { createSupportModels } from '@bitrate/support-core/ai-sdk'
import { createQdrantClient } from '../knowledge/create-qdrant-client.js'
import { QdrantKnowledgeIndex } from '../knowledge/qdrant-knowledge-index.js'
import type { SupportChatConfig } from './support-chat-config.js'
import type { SupportResponder } from './support-responder.js'

/**
 * The support agent from configuration: the chat model at low effort (short answers, and
 * thinking is billed as output), the embedding model, and the Qdrant knowledge index.
 */
export function createSupportResponder(config: SupportChatConfig): SupportResponder {
  const models = createSupportModels({
    anthropicApiKey: config.anthropicApiKey,
    openaiApiKey: config.openaiApiKey,
  })
  return new SupportAgent({
    chatModel: models.chatModel(config.chatModel, { effort: 'low' }),
    embedder: models.embedder(config.embedModel),
    index: new QdrantKnowledgeIndex(createQdrantClient(config)),
  })
}
