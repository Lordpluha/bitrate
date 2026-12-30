import type { KnowledgeQuery } from '@bitrate/support-core'
import type { QdrantClient } from '@qdrant/js-client-rest'
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest'
import { KNOWLEDGE_ALIAS } from './knowledge-collection-name.js'
import { QdrantKnowledgeIndex } from './qdrant-knowledge-index.js'

interface FakePoint {
  score: number
  payload?: Record<string, unknown>
}
type QueryRequest = Parameters<QdrantClient['query']>[1]
type Query = (collection: string, request: QueryRequest) => Promise<{ points: FakePoint[] }>

const baseQuery: KnowledgeQuery = {
  vector: [0.1, 0.2],
  text: 'how do I share a playlist',
  audiences: ['listener', 'all'],
  limit: 5,
}

const helpPayload = { chunkId: 'listener/en/a.md#0', title: 'Playlists', text: 'Share it' }

describe('QdrantKnowledgeIndex', () => {
  let query: Mock<Query>
  let index: QdrantKnowledgeIndex

  beforeEach(() => {
    query = vi.fn<Query>().mockResolvedValue({ points: [] })
    index = new QdrantKnowledgeIndex({ query } as unknown as QdrantClient)
  })

  function sentRequest(): QueryRequest | undefined {
    return query.mock.calls[0]?.[1]
  }

  it('searches the alias with the vector, limit and payloads', async () => {
    await index.search(baseQuery)

    expect(query).toHaveBeenCalledWith(
      KNOWLEDGE_ALIAS,
      expect.objectContaining({ query: [0.1, 0.2], limit: 5, with_payload: true }),
    )
  })

  it('filters by audience only when no locale is given', async () => {
    await index.search(baseQuery)

    expect(sentRequest()?.filter).toEqual({
      must: [{ key: 'audience', match: { any: ['listener', 'all'] } }],
    })
  })

  it('also filters by locale when one is given', async () => {
    await index.search({ ...baseQuery, locale: 'uk' })

    expect(sentRequest()?.filter).toEqual({
      must: [
        { key: 'audience', match: { any: ['listener', 'all'] } },
        { key: 'locale', match: { value: 'uk' } },
      ],
    })
  })

  it('returns the hits in the order Qdrant ranked them', async () => {
    query.mockResolvedValue({
      points: [
        { score: 0.9, payload: helpPayload },
        { score: 0.4, payload: { ...helpPayload, chunkId: 'b#0', url: 'https://bitrate.me/x' } },
      ],
    })

    await expect(index.search(baseQuery)).resolves.toEqual([
      { ...helpPayload, score: 0.9 },
      { ...helpPayload, chunkId: 'b#0', url: 'https://bitrate.me/x', score: 0.4 },
    ])
  })

  it('drops points whose payload is not a knowledge chunk', async () => {
    query.mockResolvedValue({
      points: [
        { score: 0.9, payload: { foreign: true } },
        { score: 0.3, payload: helpPayload },
      ],
    })

    await expect(index.search(baseQuery)).resolves.toEqual([{ ...helpPayload, score: 0.3 }])
  })

  it('finds nothing in an empty index', async () => {
    await expect(index.search(baseQuery)).resolves.toEqual([])
  })
})
