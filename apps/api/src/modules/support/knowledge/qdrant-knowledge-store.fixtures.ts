import type { KnowledgeChunk } from '@bitrate/support-core'
import { jest } from '@jest/globals'
import type { QdrantClient } from '@qdrant/js-client-rest'
import type { KnowledgePoint } from './knowledge-store'

/** What the fake Qdrant holds: alias name → collection name, and the collection names. */
export interface FakeQdrantState {
  aliases: Record<string, string>
  collections: string[]
}

/** An in-memory stand-in for the Qdrant client methods the knowledge store uses. */
export function fakeQdrant(initial: Partial<FakeQdrantState> = {}) {
  const state: FakeQdrantState = { aliases: {}, collections: [], ...initial }
  const calls = {
    getAliases: jest.fn(() =>
      Promise.resolve({
        aliases: Object.entries(state.aliases).map(([alias_name, collection_name]) => ({
          alias_name,
          collection_name,
        })),
      }),
    ),
    getCollections: jest.fn(() =>
      Promise.resolve({ collections: state.collections.map((name) => ({ name })) }),
    ),
    deleteCollection: jest.fn((name: string) => {
      state.collections = state.collections.filter((existing) => existing !== name)
      return Promise.resolve(true)
    }),
    createCollection: jest.fn((name: string, _config: object) => {
      state.collections.push(name)
      return Promise.resolve(true)
    }),
    createPayloadIndex: jest.fn((_name: string, _index: object) => Promise.resolve({})),
    upsert: jest.fn((_name: string, _request: object) => Promise.resolve({})),
    updateCollectionAliases: jest.fn((_request: object) => Promise.resolve(true)),
  }
  return { state, calls, client: calls as unknown as QdrantClient }
}

export function knowledgeChunk(index: number, url?: string): KnowledgeChunk {
  return {
    id: `chunk-${index}`,
    slug: `article-${index}`,
    title: `Article ${index}`,
    audience: 'listener',
    locale: 'en',
    text: `Text ${index}`,
    ...(url === undefined ? {} : { url }),
  }
}

export function knowledgePoints(count: number): KnowledgePoint[] {
  return Array.from({ length: count }, (_, index) => ({
    vector: [index, 0.5, 0.25],
    chunk: knowledgeChunk(index),
  }))
}
