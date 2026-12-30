import { afterEach, describe, expect, it, vi } from 'vitest'
import { QdrantKnowledgeIndex } from '../knowledge/qdrant-knowledge-index.js'
import { createSupportResponder } from './create-support-responder.js'
import type { SupportChatConfig } from './support-chat-config.js'

interface ModelCall {
  kind: string
  args: unknown[]
}

const mockAgentOptions: Record<string, unknown>[] = []
const mockModelKeys: unknown[] = []
const mockQdrantConfigs: unknown[] = []

vi.mock('@bitrate/support-core', () => ({
  SupportAgent: class {
    constructor(options: Record<string, unknown>) {
      mockAgentOptions.push(options)
    }
  },
}))

vi.mock('@bitrate/support-core/ai-sdk', () => ({
  createSupportModels: (keys: unknown) => {
    mockModelKeys.push(keys)
    return {
      chatModel: (...args: unknown[]): ModelCall => ({ kind: 'chat', args }),
      embedder: (...args: unknown[]): ModelCall => ({ kind: 'embedder', args }),
    }
  },
}))

vi.mock('../knowledge/create-qdrant-client.js', () => ({
  createQdrantClient: (config: unknown) => {
    mockQdrantConfigs.push(config)
    return {}
  },
}))

const config: SupportChatConfig = {
  chatModel: 'anthropic:claude-haiku-5-5',
  embedModel: 'openai:text-embedding-3-small',
  anthropicApiKey: 'anthropic-key',
  openaiApiKey: 'openai-key',
  qdrantUrl: 'http://qdrant:6333',
}

describe('createSupportResponder', () => {
  afterEach(() => {
    mockAgentOptions.length = 0
    mockModelKeys.length = 0
    mockQdrantConfigs.length = 0
  })

  it('creates the models with both API keys', () => {
    createSupportResponder(config)

    expect(mockModelKeys).toEqual([
      { anthropicApiKey: 'anthropic-key', openaiApiKey: 'openai-key' },
    ])
  })

  it('builds the agent from the low-effort chat model, the embedder and the Qdrant index', () => {
    createSupportResponder(config)

    expect(mockAgentOptions).toHaveLength(1)
    const [options] = mockAgentOptions
    expect(options?.chatModel).toEqual({
      kind: 'chat',
      args: ['anthropic:claude-haiku-5-5', { effort: 'low' }],
    })
    expect(options?.embedder).toEqual({
      kind: 'embedder',
      args: ['openai:text-embedding-3-small'],
    })
    expect(options?.index).toBeInstanceOf(QdrantKnowledgeIndex)
    expect(mockQdrantConfigs).toEqual([config])
  })
})
