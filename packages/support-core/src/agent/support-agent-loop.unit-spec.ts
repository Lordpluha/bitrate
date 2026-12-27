import { describe, expect, it } from 'vitest'
import {
  collect,
  conversation,
  deleteAccountHit,
  searchStep,
  setupAgent,
} from '../testing/agent-harness.js'
import { FakeEmbedder } from '../testing/fake-embedder.js'
import { InMemoryKnowledgeIndex, type StoredHit } from '../testing/in-memory-knowledge-index.js'
import { ScriptedChatModel } from '../testing/scripted-chat-model.js'
import { SupportAgent } from './support-agent.js'

const agentWithSteps = (maxSteps: number) =>
  new SupportAgent({
    chatModel: new ScriptedChatModel([]),
    embedder: new FakeEmbedder(),
    index: new InMemoryKnowledgeIndex([]),
    policy: { maxSteps },
  })

const citedIds = (events: Awaited<ReturnType<typeof collect>>) =>
  events.flatMap((event) => (event.type === 'citation' ? [event.citation.chunkId] : []))

describe('SupportAgent tool loop', () => {
  it('needs at least two steps: one to search, one to answer', () => {
    expect(() => agentWithSteps(1)).toThrow(RangeError)
    expect(() => agentWithSteps(2)).not.toThrow()
  })

  it('does not announce a state change for a conversation already with the bot', async () => {
    const { agent } = setupAgent([searchStep('x'), { text: 'Answer.' }])

    const events = await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(events.some((event) => event.type === 'state')).toBe(false)
  })

  it('stops after the last allowed step even if the model keeps calling tools', async () => {
    const { agent, model } = setupAgent([
      searchStep('x'),
      searchStep('x'),
      searchStep('x'),
      searchStep('x'),
      { text: 'Too late.' },
    ])

    const events = await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(model.calls).toHaveLength(4)
    expect(events.at(-1)).toMatchObject({ type: 'done', outcome: 'fallback', grounded: false })
  })

  it('treats a whitespace-only answer as no answer', async () => {
    const { agent } = setupAgent([searchStep('delete account'), { text: '  ' }])

    const events = await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(events.at(-1)).toMatchObject({ type: 'done', outcome: 'fallback', grounded: false })
  })

  it('gives the model its own tool call back before the tool result', async () => {
    const { agent, model } = setupAgent([searchStep('delete account'), { text: 'Answer.' }])

    await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(model.calls[1]?.messages.slice(-2)).toEqual([
      {
        role: 'assistant',
        content: '',
        toolCalls: [
          { id: 'call-1-1', name: 'search_knowledge', input: { query: 'delete account' } },
        ],
      },
      expect.objectContaining({
        role: 'tool',
        toolCallId: 'call-1-1',
        toolName: 'search_knowledge',
      }),
    ])
  })

  it('reports a hand-off as not grounded, even after a successful search', async () => {
    const { agent } = setupAgent([
      searchStep('delete account'),
      { toolCalls: [{ name: 'handoff_to_operator', input: { reason: 'wants a person' } }] },
    ])

    const events = await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(events.at(-1)).toEqual({
      type: 'done',
      outcome: 'handed-off',
      grounded: false,
      usage: { inputTokens: 20, outputTokens: 10 },
    })
  })

  it('cites a document by its first chunk found', async () => {
    const laterChunk: StoredHit = {
      ...deleteAccountHit,
      chunkId: 'listener/en/delete-account#1',
      score: 0.5,
    }
    const { agent } = setupAgent(
      [searchStep('delete account'), { text: 'Email us.' }],
      [deleteAccountHit, laterChunk],
    )

    const events = await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(citedIds(events)).toEqual([deleteAccountHit.chunkId])
  })

  it('tells documents without a url apart by their title', async () => {
    const noUrl = (title: string, score: number): StoredHit => ({
      chunkId: `listener/en/${title}#0`,
      title,
      text: `About ${title}.`,
      score,
      audience: 'listener',
      locale: 'en',
    })
    const { agent } = setupAgent(
      [searchStep('account'), { text: 'Answer.' }],
      [noUrl('billing', 0.9), noUrl('privacy', 0.8)],
    )

    const events = await collect(agent.respond({ conversation: conversation(), message: 'x' }))

    expect(citedIds(events)).toEqual(['listener/en/billing#0', 'listener/en/privacy#0'])
  })
})
