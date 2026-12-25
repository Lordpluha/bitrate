import { describe, expect, it } from '@jest/globals'
import { LEGAL_KNOWLEDGE_SOURCES } from './legal-knowledge-sources'

describe('LEGAL_KNOWLEDGE_SOURCES', () => {
  it('allows only Markdown files', () => {
    for (const file of Object.keys(LEGAL_KNOWLEDGE_SOURCES)) {
      expect(file).toMatch(/\.md$/)
    }
  })

  it('links every legal text to its public page, so the assistant can cite it', () => {
    for (const source of Object.values(LEGAL_KNOWLEDGE_SOURCES)) {
      expect(source.url).toMatch(/^https:\/\/bitrate\.me\/legal\/[a-z-]+$/)
    }
  })

  it('links each legal text to a page of its own', () => {
    const urls = Object.values(LEGAL_KNOWLEDGE_SOURCES).map((source) => source.url)

    expect(new Set(urls).size).toBe(urls.length)
  })
})
