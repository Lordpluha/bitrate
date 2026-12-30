import { afterEach, describe, expect, it, vi } from 'vitest'
import { createKnowledgeEmbedder } from './create-knowledge-embedder.js'
import type { KnowledgeConfig } from './knowledge-config.js'

type Embed = (texts: readonly string[]) => Promise<number[][]>
type Embedder = (model: string) => { embed: Embed }
type CreateSupportModels = (options: { openaiApiKey: string }) => { embedder: Embedder }

const { embed, embedder, createSupportModels } = vi.hoisted(() => {
  const embed = vi.fn<Embed>()
  const embedder = vi.fn<Embedder>(() => ({ embed }))
  return { embed, embedder, createSupportModels: vi.fn<CreateSupportModels>(() => ({ embedder })) }
})

vi.mock('@bitrate/support-core/ai-sdk', () => ({ createSupportModels }))

const config: KnowledgeConfig = {
  qdrantUrl: 'http://qdrant:6333',
  openaiApiKey: 'sk-test',
  embedModel: 'openai:text-embedding-3-small',
  knowledgeDir: '/knowledge',
}

describe('createKnowledgeEmbedder', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('embeds the texts with the configured model and OpenAI key', async () => {
    embed.mockResolvedValue([
      [0.1, 0.2],
      [0.3, 0.4],
    ])

    const vectors = await createKnowledgeEmbedder(config)(['a', 'b'])

    expect(vectors).toEqual([
      [0.1, 0.2],
      [0.3, 0.4],
    ])
    expect(createSupportModels).toHaveBeenCalledWith({ openaiApiKey: 'sk-test' })
    expect(embedder).toHaveBeenCalledWith('openai:text-embedding-3-small')
    expect(embed).toHaveBeenCalledWith(['a', 'b'])
  })

  it('creates the models only when it first embeds', () => {
    createKnowledgeEmbedder(config)

    expect(createSupportModels).not.toHaveBeenCalled()
  })
})
