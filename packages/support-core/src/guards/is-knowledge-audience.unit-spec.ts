import { describe, expect, it } from 'vitest'
import { isAudience } from './is-audience.js'
import { isKnowledgeAudience } from './is-knowledge-audience.js'

describe('isAudience', () => {
  it('accepts listeners and artists only', () => {
    expect(isAudience('listener')).toBe(true)
    expect(isAudience('artist')).toBe(true)
    expect(isAudience('all')).toBe(false)
    expect(isAudience('fans')).toBe(false)
  })
})

describe('isKnowledgeAudience', () => {
  it('accepts both audiences and the shared "all" audience', () => {
    expect(isKnowledgeAudience('all')).toBe(true)
    expect(isKnowledgeAudience('listener')).toBe(true)
    expect(isKnowledgeAudience('artist')).toBe(true)
    expect(isKnowledgeAudience('fans')).toBe(false)
  })
})
