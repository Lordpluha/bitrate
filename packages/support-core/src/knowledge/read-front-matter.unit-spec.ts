import { describe, expect, it } from 'vitest'
import { readFrontMatter } from './read-front-matter.js'

const fieldsOf = (raw: string) => Object.fromEntries(readFrontMatter(raw)?.fields ?? [])

describe('readFrontMatter', () => {
  it('reads scalar fields, lists and the body after the closing marker', () => {
    const result = readFrontMatter(
      '---\ntitle: "Hello"\nsources:\n  - a\n  - \'b\'\n---\nBody\nend',
    )

    expect(Object.fromEntries(result?.fields ?? [])).toEqual({
      title: 'Hello',
      sources: ['a', 'b'],
    })
    expect(result?.body).toBe('Body\nend')
  })

  it('returns undefined when the text does not open with a marker', () => {
    expect(readFrontMatter('title: x\n---\nBody')).toBeUndefined()
  })

  it('returns undefined when the front matter is never closed', () => {
    expect(readFrontMatter('---\ntitle: x\nBody')).toBeUndefined()
  })

  it('starts a list for a key with only whitespace after the colon', () => {
    expect(fieldsOf('---\nsources:   \n  - a\n---\n')).toEqual({ sources: ['a'] })
  })

  it('ignores list items that are not indented', () => {
    expect(fieldsOf('---\nsources:\n- a\n---\n')).toEqual({ sources: [] })
  })

  it('leaves a list empty when a field follows its key', () => {
    expect(fieldsOf('---\nsources:\ntitle: x\n---\n')).toEqual({ sources: [], title: 'x' })
  })

  it('skips lines without a valid key', () => {
    expect(fieldsOf('---\ngarbage\n1abc: x\nab c: y\n: z\nok_key-2: v\n---\n')).toEqual({
      'ok_key-2': 'v',
    })
  })
})
