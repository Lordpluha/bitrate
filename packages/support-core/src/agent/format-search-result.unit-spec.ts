import { describe, expect, it } from 'vitest'
import type { KnowledgeHit } from '../ports.js'
import { NO_RESULTS_MARKER } from '../prompts/markers.js'
import { formatSearchResult } from './format-search-result.js'

const hit = (title: string, text: string): KnowledgeHit => ({
  chunkId: `${title}#0`,
  title,
  text,
  score: 0.9,
})

describe('formatSearchResult', () => {
  it('tells the model when there is nothing to show', () => {
    expect(formatSearchResult([])).toBe(NO_RESULTS_MARKER)
  })

  it('numbers the articles from 1 in the given order', () => {
    const result = formatSearchResult([hit('First', 'one'), hit('Second', 'two')])

    expect(result).toBe(
      '<article index="1" title="First">\none\n</article>\n' +
        '<article index="2" title="Second">\ntwo\n</article>',
    )
  })

  it('escapes the title so it cannot break out of its attribute', () => {
    const result = formatSearchResult([hit('A & "B" <c>', 'body')])

    expect(result).toContain('title="A &amp; &quot;B&quot; &lt;c>"')
  })
})
