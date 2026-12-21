import { faker } from '@faker-js/faker'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { sample, sanitizeUsername } from './seed.helpers'

describe('sanitizeUsername', () => {
  it('lowercases letters and keeps digits, underscores and dashes', () => {
    expect(sanitizeUsername('DJ_Mix-2024')).toBe('dj_mix-2024')
  })

  it('replaces each run of unsafe characters with a single underscore', () => {
    expect(sanitizeUsername('Daft  Punk & Co.')).toBe('daft_punk_co_')
  })

  it('collapses existing underscore runs too', () => {
    expect(sanitizeUsername('a___b')).toBe('a_b')
  })

  it('cuts the result to 50 characters', () => {
    const result = sanitizeUsername('x'.repeat(80))

    expect(result).toBe('x'.repeat(50))
  })
})

describe('sample', () => {
  const items = Array.from({ length: 10 }, (_, index) => index)

  beforeEach(() => {
    faker.seed(42)
  })

  it('returns an empty list for no items', () => {
    expect(sample([], 1, 3)).toEqual([])
  })

  it('picks between min and max distinct items from the list', () => {
    for (let run = 0; run < 20; run += 1) {
      const picked = sample(items, 1, 2)

      expect(picked.length).toBeGreaterThanOrEqual(1)
      expect(picked.length).toBeLessThanOrEqual(2)
      expect(new Set(picked).size).toBe(picked.length)
      for (const item of picked) expect(items).toContain(item)
    }
  })

  it('returns exactly min items when min equals max', () => {
    expect(sample(items, 3, 3)).toHaveLength(3)
  })

  it('never asks for more items than exist', () => {
    expect(sample(['a', 'b'], 5, 8).sort()).toEqual(['a', 'b'])
  })
})
