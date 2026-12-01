import { describe, expect, it } from 'vitest'
import { relationTo } from './relationTo'

const circle = { meId: 'me', friendIds: new Set(['f1']), requestedIds: new Set(['r1']) }

describe('relationTo', () => {
  it.each([
    ['me', 'self'],
    ['f1', 'friend'],
    ['r1', 'requested'],
    ['x1', 'none'],
  ] as const)('sees %s as %s', (userId, relation) => {
    expect(relationTo(userId, circle)).toBe(relation)
  })

  it('treats someone as a friend even with a stale pending request', () => {
    expect(relationTo('f1', { ...circle, requestedIds: new Set(['f1']) })).toBe('friend')
  })
})
