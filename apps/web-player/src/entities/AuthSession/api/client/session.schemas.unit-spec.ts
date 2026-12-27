import { describe, expect, it } from 'vitest'

import { authSessionsSchema } from './session.schemas'

const session = {
  createdAt: '2026-01-01T00:00:00.000Z',
  current: false,
  expiresAt: '2026-02-01T00:00:00.000Z',
  id: 's1',
}

describe('authSessionsSchema', () => {
  it('keeps every field of each session', () => {
    expect(authSessionsSchema.parse([session])).toEqual([session])
  })

  it('rejects a session without an id', () => {
    const { id: _id, ...withoutId } = session

    expect(authSessionsSchema.safeParse([withoutId]).success).toBe(false)
  })
})
