import { describe, expect, it } from 'vitest'
import { toCitation } from './to-citation.js'

describe('toCitation', () => {
  it('keeps the url of a hit that has one', () => {
    const citation = toCitation({
      chunkId: 'a#0',
      title: 'A',
      url: 'https://bitrate.me/a',
      text: 'x',
      score: 1,
    })

    expect(citation).toStrictEqual({ chunkId: 'a#0', title: 'A', url: 'https://bitrate.me/a' })
  })

  it('leaves the url out of a hit without one', () => {
    const citation = toCitation({ chunkId: 'b#0', title: 'B', text: 'x', score: 1 })

    expect(citation).toStrictEqual({ chunkId: 'b#0', title: 'B' })
    expect('url' in citation).toBe(false)
  })
})
