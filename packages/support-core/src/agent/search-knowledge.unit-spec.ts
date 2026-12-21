import { describe, expect, it } from 'vitest'
import type { Embedder } from '../ports.js'
import { conversation, deleteAccountHit } from '../testing/agent-harness.js'
import { FakeEmbedder } from '../testing/fake-embedder.js'
import { InMemoryKnowledgeIndex, type StoredHit } from '../testing/in-memory-knowledge-index.js'
import { DEFAULT_POLICY } from './policy.js'
import { searchKnowledge } from './search-knowledge.js'

function depsWith(hits: StoredHit[], embedder: Embedder = new FakeEmbedder()) {
  const index = new InMemoryKnowledgeIndex(hits)
  return { index, deps: { embedder, index, policy: DEFAULT_POLICY } }
}

describe('searchKnowledge', () => {
  it('fails when the embedder returns no vector', async () => {
    const empty: Embedder = { provider: 'fake', modelId: 'empty', embed: async () => [] }
    const { deps, index } = depsWith([deleteAccountHit], empty)

    await expect(searchKnowledge(deps, 'x', conversation())).rejects.toThrow(Error)
    expect(index.queries).toHaveLength(0)
  })

  it('keeps a hit whose score equals the relevance threshold', async () => {
    const borderline: StoredHit = { ...deleteAccountHit, score: DEFAULT_POLICY.minRelevance }
    const { deps } = depsWith([borderline])

    const hits = await searchKnowledge(deps, 'delete', conversation())

    expect(hits.map((hit) => hit.chunkId)).toEqual([borderline.chunkId])
  })

  it('prefers the user’s locale and does not search other locales when it has a hit', async () => {
    const polish: StoredHit = {
      ...deleteAccountHit,
      chunkId: 'listener/pl/delete-account#0',
      locale: 'pl',
      score: 0.95,
    }
    const { deps, index } = depsWith([deleteAccountHit, polish])

    const hits = await searchKnowledge(deps, 'delete', conversation())

    expect(hits.map((hit) => hit.chunkId)).toEqual([deleteAccountHit.chunkId])
    expect(index.queries).toHaveLength(1)
  })
})
