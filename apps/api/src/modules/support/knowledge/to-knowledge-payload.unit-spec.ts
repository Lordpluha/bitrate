import { describe, expect, it } from '@jest/globals'
import { knowledgeChunk } from './qdrant-knowledge-store.fixtures'
import { toKnowledgePayload } from './to-knowledge-payload'

describe('toKnowledgePayload', () => {
  it('stores the whole chunk, including its public URL', () => {
    expect(toKnowledgePayload(knowledgeChunk(3, 'https://bitrate.me/help/3'))).toEqual({
      chunkId: 'chunk-3',
      slug: 'article-3',
      title: 'Article 3',
      audience: 'listener',
      locale: 'en',
      text: 'Text 3',
      url: 'https://bitrate.me/help/3',
    })
  })

  it('stores no url field for a chunk without a public page', () => {
    expect(Object.keys(toKnowledgePayload(knowledgeChunk(3)))).not.toContain('url')
  })
})
