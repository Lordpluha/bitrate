import { describe, expect, it } from 'vitest'
import {
  KNOWLEDGE_COLLECTION_PREFIX,
  knowledgeCollectionName,
} from './knowledge-collection-name.js'
import type { KnowledgeFile } from './read-knowledge-files.js'

const MODEL = 'openai:text-embedding-3-small'
const article: KnowledgeFile = { kind: 'help', path: 'listener/en/a.md', raw: 'Hello' }

describe('knowledgeCollectionName', () => {
  it('names the collection after the prefix, the model and a short hash', () => {
    expect(knowledgeCollectionName(MODEL, [article])).toMatch(
      new RegExp(`^${KNOWLEDGE_COLLECTION_PREFIX}openai_text_embedding_3_small_[0-9a-f]{12}$`),
    )
  })

  it('keeps the name for unchanged sources', () => {
    expect(knowledgeCollectionName(MODEL, [article])).toBe(
      knowledgeCollectionName(MODEL, [{ ...article }]),
    )
  })

  it('changes the name when a source text changes', () => {
    expect(knowledgeCollectionName(MODEL, [article])).not.toBe(
      knowledgeCollectionName(MODEL, [{ ...article, raw: 'Hello again' }]),
    )
  })

  it('changes the name when a source is added', () => {
    expect(knowledgeCollectionName(MODEL, [])).not.toBe(knowledgeCollectionName(MODEL, [article]))
  })

  it('changes the name when the embedding model changes', () => {
    expect(knowledgeCollectionName(MODEL, [article])).not.toBe(
      knowledgeCollectionName('openai:text-embedding-3-large', [article]),
    )
  })
})
