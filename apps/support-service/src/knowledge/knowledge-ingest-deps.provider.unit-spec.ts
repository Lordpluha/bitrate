import { ConfigService } from '@nestjs/config'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Env } from '../config/env.schema.js'
import { buildKnowledgeChunks } from './build-knowledge-chunks.js'
import { createKnowledgeEmbedder } from './create-knowledge-embedder.js'
import { createQdrantClient } from './create-qdrant-client.js'
import type { KnowledgeIngestDeps } from './knowledge-ingest-deps.js'
import { KNOWLEDGE_INGEST_DEPS } from './knowledge-ingest-deps.js'
import { knowledgeIngestDepsProvider } from './knowledge-ingest-deps.provider.js'
import { QdrantKnowledgeStore } from './qdrant-knowledge-store.js'
import { readKnowledgeFiles } from './read-knowledge-files.js'

vi.mock('./create-qdrant-client.js', () => ({ createQdrantClient: vi.fn(() => ({ fake: 1 })) }))
vi.mock('./create-knowledge-embedder.js', () => ({ createKnowledgeEmbedder: vi.fn() }))

type Embed = KnowledgeIngestDeps['embed']

const configured: Record<string, string> = {
  QDRANT_URL: 'http://qdrant:6333',
  OPENAI_API_KEY: 'sk-test',
  SUPPORT_EMBED_MODEL: 'openai:text-embedding-3-small',
  SUPPORT_KNOWLEDGE_DIR: '/knowledge',
}

function configService(values: Record<string, string>): ConfigService<Env, true> {
  const fake = {
    get: (key: string) => values[key],
    getOrThrow: (key: string) => values[key],
  }
  return fake as unknown as ConfigService<Env, true>
}

function build(values: Record<string, string>): KnowledgeIngestDeps {
  return knowledgeIngestDepsProvider.useFactory(configService(values)) as KnowledgeIngestDeps
}

describe('knowledgeIngestDepsProvider', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('provides the ingest deps from the app config', () => {
    expect(knowledgeIngestDepsProvider.provide).toBe(KNOWLEDGE_INGEST_DEPS)
    expect(knowledgeIngestDepsProvider.inject).toEqual([ConfigService])
  })

  it('reads and chunks the bundled sources in every configuration', () => {
    for (const deps of [build({}), build(configured)]) {
      expect(deps.readFiles).toBe(readKnowledgeFiles)
      expect(deps.toChunks).toBe(buildKnowledgeChunks)
    }
  })

  it('leaves the store out and refuses to embed when Qdrant is not configured', async () => {
    const deps = build({})

    expect(deps.config).toBeUndefined()
    expect(deps.store).toBeUndefined()
    await expect(deps.embed(['text'])).rejects.toThrow('not configured')
    expect(createQdrantClient).not.toHaveBeenCalled()
  })

  it('connects the store to Qdrant and embeds with the configured model', () => {
    const embed = vi.fn<Embed>()
    vi.mocked(createKnowledgeEmbedder).mockReturnValue(embed)

    const deps = build(configured)
    const { config } = deps
    if (!config) throw new Error('The provider built no knowledge config')

    expect(config).toMatchObject({
      qdrantUrl: 'http://qdrant:6333',
      embedModel: 'openai:text-embedding-3-small',
      knowledgeDir: '/knowledge',
    })
    expect(deps.store).toBeInstanceOf(QdrantKnowledgeStore)
    expect(createQdrantClient).toHaveBeenCalledWith(config)
    expect(createKnowledgeEmbedder).toHaveBeenCalledWith(config)
    expect(deps.embed).toBe(embed)
  })
})
