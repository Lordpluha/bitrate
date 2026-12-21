import { describe, expect, it } from 'vitest'
import { packBlocks } from './pack-blocks.js'

describe('packBlocks', () => {
  it('returns no parts for no blocks', () => {
    expect(packBlocks([], 5)).toEqual([])
  })

  it('joins blocks whose combined length equals the limit', () => {
    expect(packBlocks(['ab', 'cd'], 6)).toEqual(['ab\n\ncd'])
  })

  it('starts a new part when the next block would exceed the limit', () => {
    expect(packBlocks(['ab', 'cd'], 5)).toEqual(['ab', 'cd'])
  })

  it('keeps an oversized first block as its own part without an empty part', () => {
    expect(packBlocks(['abcdef', 'g'], 3)).toEqual(['abcdef', 'g'])
  })
})
