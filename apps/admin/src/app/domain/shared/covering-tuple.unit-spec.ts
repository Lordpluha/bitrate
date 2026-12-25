import { describe, expect, it } from 'vitest'
import { coveringTuple } from './covering-tuple'

type Status = 'OPEN' | 'CLOSED'

describe('coveringTuple', () => {
  it('returns the members it was given, in the caller’s order', () => {
    const statuses = coveringTuple<Status>()(['CLOSED', 'OPEN'])

    expect(statuses).toEqual(['CLOSED', 'OPEN'])
  })
})
