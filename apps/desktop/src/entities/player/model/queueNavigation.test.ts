import { describe, expect, it } from 'vitest'
import { indexAfterEnd, nextIndex, previousIndex } from './queueNavigation'
import { linearOrder, shuffleOrder } from './shuffleOrder'

describe('queue navigation', () => {
  it('moves forward and stops at the end without repeat', () => {
    expect(nextIndex({ length: 3, index: 0, repeat: 'off' })).toBe(1)
    expect(nextIndex({ length: 3, index: 2, repeat: 'off' })).toBeNull()
  })

  it('wraps to the start when the queue repeats', () => {
    expect(nextIndex({ length: 3, index: 2, repeat: 'all' })).toBe(0)
    expect(previousIndex({ length: 3, index: 0, repeat: 'all' })).toBe(2)
  })

  it('repeats one track only when it ends by itself', () => {
    expect(indexAfterEnd({ length: 3, index: 1, repeat: 'one' })).toBe(1)
    expect(nextIndex({ length: 3, index: 1, repeat: 'one' })).toBe(2)
  })

  it('has nothing to play in an empty queue', () => {
    expect(nextIndex({ length: 0, index: 0, repeat: 'all' })).toBeNull()
    expect(previousIndex({ length: 0, index: 0, repeat: 'all' })).toBeNull()
    expect(indexAfterEnd({ length: 0, index: 0, repeat: 'one' })).toBeNull()
  })

  it('stays at the start going back without repeat', () => {
    expect(previousIndex({ length: 3, index: 0, repeat: 'off' })).toBeNull()
  })

  it('goes back to the track before', () => {
    expect(previousIndex({ length: 3, index: 2, repeat: 'off' })).toBe(1)
  })
})

describe('shuffleOrder', () => {
  it('starts with the chosen track and visits every track once', () => {
    const order = shuffleOrder(5, 3, () => 0.5)
    expect(order[0]).toBe(3)
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4])
  })

  it('shuffles the remaining tracks with the given random source', () => {
    expect(shuffleOrder(4, 0, () => 0)).toEqual([0, 2, 3, 1])
  })

  it('keeps every track in place when each draw picks the last slot', () => {
    expect(shuffleOrder(4, 0, () => 0.99)).toEqual([0, 1, 2, 3])
  })

  it('is empty for an empty queue', () => {
    expect(shuffleOrder(0, 0)).toEqual([])
    expect(linearOrder(3)).toEqual([0, 1, 2])
  })
})
