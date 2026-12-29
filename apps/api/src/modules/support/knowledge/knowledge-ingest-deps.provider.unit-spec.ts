import type { AppConfig } from '@common/config'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { ConfigService } from '@nestjs/config'
import { buildKnowledgeChunks } from './build-knowledge-chunks'
import { createKnowledgeEmbedder } from './create-knowledge-embedder'
import { createQdrantClient } from './create-qdrant-client'
import type { KnowledgeIngestDeps } from './knowledge-ingest-deps'
import { KNOWLEDGE_INGEST_DEPS } from './knowledge-ingest-deps'
import { knowledgeIngestDepsProvider } from './knowledge-ingest-deps.provider'
import { QdrantKnowledgeStore } from './qdrant-knowledge-store'
import { readKnowledgeFiles } from './read-knowledge-files'

jest.mock('./create-qdrant-client', () => ({ createQdrantClient: jest.fn(() => ({ fake: 1 })) }))
jest.mock('./create-knowledge-embedder', () => ({ createKnowledgeEmbedder: jest.fn() }))

type Embed = KnowledgeIngestDeps['embed']

const configured: Record<string, string> = {
  QDRANT_URL: 'http://qdrant:6333',
  OPENAI_API_KEY: 'sk-test',
  SUPPORT_EMBED_MODEL: 'openai:text-embedding-3-small',
  SUPPORT_KNOWLEDGE_DIR: '/knowledge',
}

function configService(values: Record<string, string>): ConfigService<AppConfig> {
  const fake = {
    get: (key: string) => values[key],
    getOrThrow: (key: string) => values[key],
  }
  return fake as unknown as ConfigService<AppConfig>
}

function build(values: Record<string, string>): KnowledgeIngestDeps {
  return knowledgeIngestDepsProvider.useFactory(configService(values)) as KnowledgeIngestDeps
}

describe('knowledgeIngestDepsProvider', () => {
  afterEach(() => {
    jest.clearAllMocks()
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
    const embed = jest.fn<Embed>()
    jest.mocked(createKnowledgeEmbedder).mockReturnValue(embed)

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
