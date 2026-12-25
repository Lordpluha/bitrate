import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { sample, sanitizeUsername } from './seed.helpers'

// `@faker-js/faker` v10 is ESM-only and the unit suite runs as CommonJS, so the two members
// `sample` uses are faked: `int` echoes a bound, `arrayElements` takes the first `count` items.
jest.mock('@faker-js/faker', () => ({
  faker: { number: { int: jest.fn() }, helpers: { arrayElements: jest.fn() } },
}))

interface FakerMock {
  faker: {
    number: { int: jest.Mock<(options: { min: number; max: number }) => number> }
    helpers: { arrayElements: jest.Mock<(items: readonly unknown[], count: number) => unknown[]> }
  }
}

const { faker } = jest.requireMock<FakerMock>('@faker-js/faker')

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
    jest.clearAllMocks()
    faker.number.int.mockImplementation((options) => options.max)
    faker.helpers.arrayElements.mockImplementation((list, count) => list.slice(0, count))
  })

  it('returns an empty list for no items without asking faker', () => {
    expect(sample([], 1, 3)).toEqual([])
    expect(faker.number.int).not.toHaveBeenCalled()
    expect(faker.helpers.arrayElements).not.toHaveBeenCalled()
  })

  it('draws a count between min and max and picks that many items', () => {
    expect(sample(items, 1, 2)).toEqual([0, 1])
    expect(faker.number.int).toHaveBeenCalledWith({ min: 1, max: 2 })
    expect(faker.helpers.arrayElements).toHaveBeenCalledWith(items, 2)
  })

  it('passes the drawn count through when it is the lower bound', () => {
    faker.number.int.mockImplementation((options) => options.min)

    expect(sample(items, 3, 5)).toEqual([0, 1, 2])
    expect(faker.helpers.arrayElements).toHaveBeenCalledWith(items, 3)
  })

  it('never asks for more items than exist', () => {
    expect(sample(['a', 'b'], 5, 8)).toEqual(['a', 'b'])
    expect(faker.number.int).toHaveBeenCalledWith({ min: 2, max: 8 })
    expect(faker.helpers.arrayElements).toHaveBeenCalledWith(['a', 'b'], 2)
  })

  it('keeps min unchanged when the list is long enough', () => {
    sample(items, 4, 6)

    expect(faker.number.int).toHaveBeenCalledWith({ min: 4, max: 6 })
  })
})
