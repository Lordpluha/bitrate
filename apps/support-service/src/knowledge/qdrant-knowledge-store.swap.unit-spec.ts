import { describe, expect, it } from 'vitest'
import { KNOWLEDGE_ALIAS } from './knowledge-collection-name.js'
import { fakeQdrant, knowledgePoints } from './qdrant-knowledge-store.fixtures.js'
import { QdrantKnowledgeStore } from './qdrant-knowledge-store.js'

const TARGET = 'support_knowledge_new'

describe('QdrantKnowledgeStore.rebuild alias swap', () => {
  it('points a new alias at the collection when there was none', async () => {
    const { client, calls } = fakeQdrant()

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(1))

    expect(calls.updateCollectionAliases.mock.calls).toEqual([
      [{ actions: [{ create_alias: { collection_name: TARGET, alias_name: KNOWLEDGE_ALIAS } }] }],
    ])
  })

  it('moves an existing alias to the collection in one request', async () => {
    const { client, calls } = fakeQdrant({
      aliases: { [KNOWLEDGE_ALIAS]: 'support_knowledge_old' },
      collections: ['support_knowledge_old'],
    })

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(1))

    expect(calls.updateCollectionAliases.mock.calls).toEqual([
      [
        {
          actions: [
            { delete_alias: { alias_name: KNOWLEDGE_ALIAS } },
            { create_alias: { collection_name: TARGET, alias_name: KNOWLEDGE_ALIAS } },
          ],
        },
      ],
    ])
  })

  it('moves the alias only after the collection is filled', async () => {
    const { client, calls } = fakeQdrant()

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(1))

    expect(calls.upsert.mock.invocationCallOrder[0]).toBeLessThan(
      calls.updateCollectionAliases.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it('drops older knowledge collections after the swap and keeps everything else', async () => {
    const { client, calls, state } = fakeQdrant({
      aliases: { [KNOWLEDGE_ALIAS]: 'support_knowledge_old' },
      collections: [
        'support_knowledge_old',
        'support_knowledge_older',
        'tracks',
        'my_support_knowledge_',
      ],
    })

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(1))

    expect(state.collections.sort()).toEqual(['my_support_knowledge_', TARGET, 'tracks'].sort())
    expect(calls.deleteCollection.mock.invocationCallOrder[0]).toBeGreaterThan(
      calls.updateCollectionAliases.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    )
  })
})
