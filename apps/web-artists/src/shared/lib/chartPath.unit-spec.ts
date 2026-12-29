import { describe, expect, it } from 'vitest'
import { monotonePath, sampleMonotone } from './chartPath'

describe('monotonePath', () => {
  it('returns an empty path for no points', () => {
    expect(monotonePath([])).toBe('')
  })

  it('returns a bare move for a single point', () => {
    expect(monotonePath([{ x: 3, y: 4 }])).toBe('M3,4')
  })

  it('draws a straight segment between two points', () => {
    expect(
      monotonePath([
        { x: 0, y: 0 },
        { x: 3, y: 6 },
      ]),
    ).toBe('M0,0 C1,2 2,4 3,6')
  })

  it('bounds interior tangents and flattens them where the slope reaches zero', () => {
    // Slopes 1, 2, 0 give tangents 1, 1.5, 0, 0; each third of a 6-wide segment is 2.
    expect(
      monotonePath([
        { x: 2, y: 1 },
        { x: 8, y: 7 },
        { x: 14, y: 19 },
        { x: 20, y: 19 },
      ]),
    ).toBe('M2,1 C4,3 6,4 8,7 C10,10 12,19 14,19 C16,19 18,19 20,19')
  })

  it('keeps a peak flat so the curve never overshoots it', () => {
    // Slopes 2 and -1 change sign, so the tangent at the peak is zero.
    expect(
      monotonePath([
        { x: 0, y: 0 },
        { x: 3, y: 6 },
        { x: 6, y: 3 },
      ]),
    ).toBe('M0,0 C1,2 2,6 3,6 C4,6 5,4 6,3')
  })
})

describe('sampleMonotone', () => {
  it('returns no samples for a zero or negative count', () => {
    expect(sampleMonotone([1, 2, 3], 0)).toEqual([])
    expect(sampleMonotone([1, 2, 3], -1)).toEqual([])
  })

  it('repeats zero when there are no values', () => {
    expect(sampleMonotone([], 3)).toEqual([0, 0, 0])
  })

  it('repeats a single value', () => {
    expect(sampleMonotone([5], 2)).toEqual([5, 5])
  })

  it('returns the first value when one sample is requested', () => {
    expect(sampleMonotone([4, 8], 1)).toEqual([4])
  })

  it('interpolates two values along the line between them', () => {
    expect(sampleMonotone([0, 3], 3)).toEqual([0, 1.5, 3])
  })

  it('passes through every value and follows the monotone curve between them', () => {
    // Slopes 3, 6, 0 give tangents 3, 4.5, 0, 0; midpoints use the Hermite basis at t = 0.5.
    expect(sampleMonotone([1, 4, 10, 10], 7)).toEqual([
      1, 2.3125, 4, 7.5625, 10, 10, 10,
    ])
  })
})
