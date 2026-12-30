import type { KnowledgeChunk } from '@bitrate/support-core'
import type { KnowledgeConfig } from './knowledge-config.js'
import type { KnowledgeStore } from './knowledge-store.js'
import type { KnowledgeFile } from './read-knowledge-files.js'

export const KNOWLEDGE_INGEST_DEPS = Symbol('KNOWLEDGE_INGEST_DEPS')

/**
 * The ingest's collaborators. The production factory (`knowledge-ingest-deps.provider.ts`)
 * wires the filesystem, the support core, the embedding model and Qdrant; tests pass fakes.
 * `config` and `store` are absent together when the feature is not configured.
 */
export interface KnowledgeIngestDeps {
  config: KnowledgeConfig | undefined
  store: KnowledgeStore | undefined
  readFiles(dir: string): Promise<KnowledgeFile[]>
  toChunks(files: readonly KnowledgeFile[]): KnowledgeChunk[]
  embed(texts: readonly string[]): Promise<number[][]>
}
