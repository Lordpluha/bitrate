import { describe, expect, it } from 'vitest'
import { formatInstagram } from './format-instagram.js'

describe('formatInstagram', () => {
  it('keeps a heading as its plain title', () => {
    expect(formatInstagram('## Delete your account')).toBe('Delete your account')
  })

  it.each([
    ['at the start of a line', '*Hi* there', 'Hi there'],
    ['inside a line, with underscores', 'say _hello_ now', 'say hello now'],
    ['at the end of the text', 'say *hello*', 'say hello'],
    ['before punctuation', 'it is *fine*.', 'it is fine.'],
  ])('drops italic markers %s', (_case, markdown, expected) => {
    expect(formatInstagram(markdown)).toBe(expected)
  })

  it('leaves underscores and asterisks inside words alone', () => {
    expect(formatInstagram('use snake_case_name or 2*3*4')).toBe('use snake_case_name or 2*3*4')
  })

  it('spells out links and strips bold and code', () => {
    expect(formatInstagram('**Email** [us](https://x.y) with `Delete`')).toBe(
      'Email us (https://x.y) with Delete',
    )
  })
})
