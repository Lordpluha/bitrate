import { describe, expect, it } from 'vitest'
import type { ModelToolCall } from '../ports.js'
import { INVALID_INPUT_MARKER } from '../prompts/markers.js'
import { conversation, deleteAccountHit } from '../testing/agent-harness.js'
import { FakeEmbedder } from '../testing/fake-embedder.js'
import { InMemoryKnowledgeIndex } from '../testing/in-memory-knowledge-index.js'
import { DEFAULT_POLICY } from './policy.js'
import { runToolCall } from './run-tool-call.js'

function setup() {
  const index = new InMemoryKnowledgeIndex([deleteAccountHit])
  return { index, deps: { embedder: new FakeEmbedder(), index, policy: DEFAULT_POLICY } }
}

const call = (name: string, input: unknown): ModelToolCall => ({ id: 'c1', name, input })

describe('runToolCall', () => {
  it('hands off with the given reason and no hits', async () => {
    const { deps } = setup()

    const outcome = await runToolCall(
      call('handoff_to_operator', { reason: ' needs a person ' }),
      conversation(),
      deps,
    )

    expect(outcome).toEqual({ content: '', hits: [], handoffReason: 'needs a person' })
  })

  it('hands off even when the model gave no reason', async () => {
    const { deps } = setup()

    const outcome = await runToolCall(call('handoff_to_operator', {}), conversation(), deps)

    expect(outcome).toEqual({ content: '', hits: [], handoffReason: 'not given' })
  })

  it('returns the relevant hits of a search', async () => {
    const { deps } = setup()

    const outcome = await runToolCall(
      call('search_knowledge', { query: 'delete account' }),
      conversation(),
      deps,
    )

    expect(outcome.hits.map((hit) => hit.chunkId)).toEqual([deleteAccountHit.chunkId])
    expect(outcome.content).toContain(deleteAccountHit.text)
    expect(outcome.handoffReason).toBeUndefined()
  })

  it('reports a search without a query as invalid, with no hits', async () => {
    const { deps, index } = setup()

    const outcome = await runToolCall(call('search_knowledge', { q: 1 }), conversation(), deps)

    expect(outcome.content.startsWith(INVALID_INPUT_MARKER)).toBe(true)
    expect(outcome.hits).toEqual([])
    expect(index.queries).toHaveLength(0)
  })

  it('reports an unknown tool as invalid without searching', async () => {
    const { deps, index } = setup()

    const outcome = await runToolCall(
      call('delete_account', { query: 'delete account' }),
      conversation(),
      deps,
    )

    expect(outcome.content).toBe(`${INVALID_INPUT_MARKER}: unknown tool "delete_account"`)
    expect(outcome.hits).toEqual([])
    expect(index.queries).toHaveLength(0)
  })
})
