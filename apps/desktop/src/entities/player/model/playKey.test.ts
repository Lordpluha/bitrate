import { describe, expect, it } from 'vitest'
import { playKey } from './playKey'

describe('playKey', () => {
  it('keys a play by its sequence and track', () => {
    expect(playKey(3, 'track-1')).toBe('3:track-1')
  })

  it('tells two plays of the same track apart', () => {
    expect(playKey(1, 'track-1')).not.toBe(playKey(2, 'track-1'))
  })
})
