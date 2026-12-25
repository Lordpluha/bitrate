import { describe, expect, it } from '@jest/globals'
import { splitFrontMatter } from './split-front-matter'

describe('splitFrontMatter', () => {
  it('reads the top-level fields and returns the trimmed body after the closing fence', () => {
    const page = splitFrontMatter(
      '---\ntitle: Getting started\nsidebar_position: 2\n---\n\n# Start\n\nnote: not a field\n',
    )

    expect([...page.fields]).toEqual([
      ['title', 'Getting started'],
      ['sidebar_position', '2'],
    ])
    expect(page.body).toBe('# Start\n\nnote: not a field')
  })

  it('trims values, drops matching quotes and keeps colons inside a value', () => {
    const page = splitFrontMatter(
      `---\ntitle:   "ADR-0013: Docs"  \nid: 'docs-sync'\nlabel:plain\nopen: "half\nlone: "\nend: x"\n---\n`,
    )

    expect(Object.fromEntries(page.fields)).toEqual({
      title: 'ADR-0013: Docs',
      id: 'docs-sync',
      label: 'plain',
      open: '"half',
      lone: '"',
      end: 'x"',
    })
  })

  it('skips nested, list and malformed lines', () => {
    const page = splitFrontMatter(
      '---\ntags:\n  - one\n  nested: value\nsidebar label: x\n: empty\nno colon\n---\nBody',
    )

    expect(Object.fromEntries(page.fields)).toEqual({ tags: '' })
  })

  it('treats a page without opening or closing fence as all body', () => {
    const plain = splitFrontMatter('\n# Title\n\nText\n\n---\n\nAfter a rule\n')
    const unclosed = splitFrontMatter('---\ntitle: Open\n\nBody')

    expect(plain.fields.size).toBe(0)
    expect(plain.body).toBe('# Title\n\nText\n\n---\n\nAfter a rule')
    expect(unclosed.fields.size).toBe(0)
    expect(unclosed.body).toBe('---\ntitle: Open\n\nBody')
  })
})
