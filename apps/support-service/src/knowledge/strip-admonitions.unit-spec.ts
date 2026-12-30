import { describe, expect, it } from 'vitest'
import { stripAdmonitions } from './strip-admonitions.js'

describe('stripAdmonitions', () => {
  it('keeps text without admonitions as it is', () => {
    expect(stripAdmonitions('First.\n\nSecond.')).toBe('First.\n\nSecond.')
  })

  it('removes an admonition with its body and collapses the blank lines left behind', () => {
    expect(stripAdmonitions('Before.\n\n:::info[Note]\nFor maintainers.\n:::\n\nAfter.')).toBe(
      'Before.\n\nAfter.',
    )
  })

  it('removes indented admonitions too', () => {
    expect(stripAdmonitions('Before.\n  :::note\n  Hidden.\n  :::\nAfter.')).toBe('Before.\nAfter.')
  })

  it('keeps a bare closing fence outside any admonition', () => {
    expect(stripAdmonitions('Before.\n:::\nAfter.')).toBe('Before.\n:::\nAfter.')
  })

  it('collapses runs of blank lines, counting whitespace-only lines as blank', () => {
    expect(stripAdmonitions('One.\n\n\n\nTwo.\n  \n\nThree.')).toBe('One.\n\nTwo.\n  \nThree.')
  })
})
