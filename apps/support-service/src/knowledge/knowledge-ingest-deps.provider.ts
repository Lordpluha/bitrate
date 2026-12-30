import type { FactoryProvider } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Env } from '../config/env.schema.js'
import { buildKnowledgeChunks } from './build-knowledge-chunks.js'
import { createKnowledgeEmbedder } from './create-knowledge-embedder.js'
import { createQdrantClient } from './create-qdrant-client.js'
import { readKnowledgeConfig } from './knowledge-config.js'
import { KNOWLEDGE_INGEST_DEPS, type KnowledgeIngestDeps } from './knowledge-ingest-deps.js'
import { QdrantKnowledgeStore } from './qdrant-knowledge-store.js'
import { readKnowledgeFiles } from './read-knowledge-files.js'

/** Wires the ingest to the filesystem, the support core, the embedding model and Qdrant. */
export const knowledgeIngestDepsProvider: FactoryProvider<KnowledgeIngestDeps> = {
  provide: KNOWLEDGE_INGEST_DEPS,
  inject: [ConfigService],
  useFactory: (configService: ConfigService<Env, true>): KnowledgeIngestDeps => {
    const config = readKnowledgeConfig(configService)
    return {
      config,
      store: config ? new QdrantKnowledgeStore(createQdrantClient(config)) : undefined,
      readFiles: readKnowledgeFiles,
      toChunks: buildKnowledgeChunks,
      embed: config
        ? createKnowledgeEmbedder(config)
        : () => Promise.reject(new Error('Support knowledge embedding is not configured')),
    }
  },
}
