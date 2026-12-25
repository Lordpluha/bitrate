import { describe, expect, it } from '@jest/globals'
import { clampLimit } from './clamp-limit'

describe('clampLimit', () => {
  it('uses the default when no limit is given', () => {
    expect(clampLimit(undefined, 20, 50)).toBe(20)
  })

  it('keeps a limit inside the range', () => {
    expect(clampLimit(7, 20, 50)).toBe(7)
  })

  it('caps a limit above the maximum and lifts one below 1', () => {
    expect(clampLimit(500, 20, 50)).toBe(50)
    expect(clampLimit(0, 20, 50)).toBe(1)
    expect(clampLimit(-3, 20, 50)).toBe(1)
  })
})
