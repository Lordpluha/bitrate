import { describe, expect, it } from 'vitest'
import { formatDuration } from './formatDuration'

describe('formatDuration', () => {
  it.each([
    [0, '0:00'],
    [7, '0:07'],
    [187.9, '3:07'],
    [3765, '1:02:45'],
    [-5, '0:00'],
    [undefined, '0:00'],
  ])('formats %s seconds as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})
