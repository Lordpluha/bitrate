import { describe, expect, it } from 'vitest'
import { formatDuration } from './apiHelpers'

describe('formatDuration', () => {
  it('formats seconds as minutes and zero-padded seconds', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(59)).toBe('0:59')
    expect(formatDuration(125)).toBe('2:05')
    expect(formatDuration(600)).toBe('10:00')
  })
})
