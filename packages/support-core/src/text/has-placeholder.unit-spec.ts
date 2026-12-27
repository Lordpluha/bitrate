import { describe, expect, it } from 'vitest'
import { hasPlaceholder } from './has-placeholder.js'

describe('hasPlaceholder', () => {
  it.each([
    ['a placeholder', '[[a]]'],
    ['a placeholder inside text', 'Wait [[DAYS]] days'],
    ['a placeholder after a lone [', 'a [ b [[x]]'],
  ])('finds %s', (_name, text) => {
    expect(hasPlaceholder(text)).toBe(true)
  })

  it.each([
    ['empty text', ''],
    ['closing brackets alone', 'ab]]'],
    ['a short closing run', 'a]]'],
    ['an empty placeholder', '[[]]'],
    ['a single closing bracket', '[[a]'],
    ['a single opening bracket', '[ab]]'],
    ['a lone [ after a letter', 'ab[c]]'],
    ['a placeholder split by a newline', '[[a\nb]]'],
    ['a ] inside the name', '[[a]b]]'],
    ['a lone ] in text', 'a]'],
  ])('rejects %s', (_name, text) => {
    expect(hasPlaceholder(text)).toBe(false)
  })
})
