import { describe, expect, it } from 'vitest'
import { KNOWLEDGE_ALIAS } from './knowledge-collection-name.js'
import { fakeQdrant, knowledgeChunk, knowledgePoints } from './qdrant-knowledge-store.fixtures.js'
import { QdrantKnowledgeStore } from './qdrant-knowledge-store.js'
import { toKnowledgePayload } from './to-knowledge-payload.js'

const TARGET = 'support_knowledge_new'

describe('QdrantKnowledgeStore.currentCollection', () => {
  it('returns the collection the search alias points at, ignoring other aliases', async () => {
    const { client } = fakeQdrant({
      aliases: { other_alias: 'unrelated', [KNOWLEDGE_ALIAS]: 'support_knowledge_old' },
    })

    await expect(new QdrantKnowledgeStore(client).currentCollection()).resolves.toBe(
      'support_knowledge_old',
    )
  })

  it('returns undefined before the alias exists', async () => {
    const { client } = fakeQdrant({ aliases: { other_alias: 'unrelated' } })

    await expect(new QdrantKnowledgeStore(client).currentCollection()).resolves.toBeUndefined()
  })
})

describe('QdrantKnowledgeStore.rebuild', () => {
  it('refuses to build a collection without points and touches nothing', async () => {
    const { client, calls } = fakeQdrant()

    await expect(new QdrantKnowledgeStore(client).rebuild(TARGET, [])).rejects.toThrow(
      'Cannot build a knowledge collection without points',
    )
    expect(calls.createCollection).not.toHaveBeenCalled()
  })

  it('creates a cosine collection sized to the vectors with keyword indexes for the filters', async () => {
    const { client, calls } = fakeQdrant()

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(2))

    expect(calls.createCollection).toHaveBeenCalledWith(TARGET, {
      vectors: { size: 3, distance: 'Cosine' },
    })
    expect(calls.createPayloadIndex.mock.calls).toEqual([
      [TARGET, { field_name: 'audience', field_schema: 'keyword', wait: true }],
      [TARGET, { field_name: 'locale', field_schema: 'keyword', wait: true }],
    ])
  })

  it('replaces a collection of the same name and keeps unrelated ones', async () => {
    const { client, calls } = fakeQdrant({ collections: ['unrelated', TARGET] })

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(1))

    expect(calls.deleteCollection.mock.calls).toEqual([[TARGET]])
    expect(calls.deleteCollection.mock.invocationCallOrder[0]).toBeLessThan(
      calls.createCollection.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it('deletes nothing before creating a collection that does not exist yet', async () => {
    const { client, calls } = fakeQdrant({ collections: ['unrelated'] })

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(1))

    expect(calls.deleteCollection).not.toHaveBeenCalled()
  })

  it('stores every point with a fresh id, its vector and the chunk as payload', async () => {
    const { client, calls } = fakeQdrant()
    const points = [{ vector: [0.1, 0.2], chunk: knowledgeChunk(7, 'https://bitrate.me/help/7') }]

    await new QdrantKnowledgeStore(client).rebuild(TARGET, points)

    expect(calls.upsert.mock.calls).toEqual([
      [
        TARGET,
        {
          wait: true,
          points: [
            {
              id: expect.stringMatching(/^[0-9a-f-]{36}$/),
              vector: [0.1, 0.2],
              payload: toKnowledgePayload(points[0]?.chunk ?? knowledgeChunk(7)),
            },
          ],
        },
      ],
    ])
  })

  it('upserts in batches of 128 points, all of them exactly once', async () => {
    const { client, calls } = fakeQdrant()

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(129))

    const batches = calls.upsert.mock.calls.map(
      ([, request]) => (request as { points: { payload: { chunkId: string } }[] }).points,
    )
    expect(batches.map((batch) => batch.length)).toEqual([128, 1])
    expect(batches.flat().map((point) => point.payload.chunkId)).toEqual(
      knowledgePoints(129).map(({ chunk }) => chunk.id),
    )
  })

  it('sends no empty batch when the points fill whole batches', async () => {
    const { client, calls } = fakeQdrant()

    await new QdrantKnowledgeStore(client).rebuild(TARGET, knowledgePoints(128))

    expect(calls.upsert).toHaveBeenCalledTimes(1)
  })
})
