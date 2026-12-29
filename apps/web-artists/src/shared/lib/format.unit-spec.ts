import { describe, expect, it } from 'vitest'
import { formatDuration } from './format'

describe('formatDuration', () => {
  it('shows whole minutes and zero-padded seconds', () => {
    expect(formatDuration(185)).toBe('3:05')
  })

  it('shows durations under a minute with a zero minute', () => {
    expect(formatDuration(42)).toBe('0:42')
  })

  it('keeps counting minutes past an hour', () => {
    expect(formatDuration(3600)).toBe('60:00')
  })
})
