import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { createKnowledgeEmbedder } from './create-knowledge-embedder'
import type { KnowledgeConfig } from './knowledge-config'

type Embed = (texts: readonly string[]) => Promise<number[][]>
type Embedder = (model: string) => { embed: Embed }
type CreateSupportModels = (options: { openaiApiKey: string }) => { embedder: Embedder }

const embed = jest.fn<Embed>()
const embedder = jest.fn<Embedder>(() => ({ embed }))
const createSupportModels = jest.fn<CreateSupportModels>(() => ({ embedder }))

jest.mock('./load-support-models', () => ({
  loadSupportModels: async () => ({ createSupportModels }),
}))

const config: KnowledgeConfig = {
  qdrantUrl: 'http://qdrant:6333',
  openaiApiKey: 'sk-test',
  embedModel: 'openai:text-embedding-3-small',
  knowledgeDir: '/knowledge',
}

describe('createKnowledgeEmbedder', () => {
  afterEach(() => {
    jest.clearAllMocks()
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

  it('loads the models only when it first embeds', () => {
    createKnowledgeEmbedder(config)

    expect(createSupportModels).not.toHaveBeenCalled()
  })
})
