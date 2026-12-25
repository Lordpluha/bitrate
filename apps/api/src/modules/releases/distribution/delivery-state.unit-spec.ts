import { describe, expect, it } from '@jest/globals'
import { DeliveryState } from '@prisma/client'
import { availabilityFromState, canTransition } from './delivery-state'

const ALL = Object.values(DeliveryState)

const ALLOWED: readonly [DeliveryState | null, readonly DeliveryState[]][] = [
  [null, [DeliveryState.SUBMITTED]],
  [DeliveryState.SUBMITTED, [DeliveryState.ACCEPTED, DeliveryState.FAILED]],
  [DeliveryState.ACCEPTED, [DeliveryState.LIVE, DeliveryState.FAILED]],
  [DeliveryState.LIVE, [DeliveryState.TAKEN_DOWN]],
  [DeliveryState.FAILED, [DeliveryState.SUBMITTED]],
  [DeliveryState.TAKEN_DOWN, [DeliveryState.SUBMITTED]],
]

describe('canTransition', () => {
  it.each(ALLOWED)('from %p allows exactly %p', (from, allowed) => {
    expect(ALL.filter((to) => canTransition(from, to))).toEqual(
      ALL.filter((to) => allowed.includes(to)),
    )
  })
})

describe('availabilityFromState', () => {
  it.each([
    [DeliveryState.SUBMITTED, 'PENDING'],
    [DeliveryState.ACCEPTED, 'PENDING'],
    [DeliveryState.LIVE, 'LIVE'],
    [DeliveryState.FAILED, 'FAILED'],
    [DeliveryState.TAKEN_DOWN, 'TAKEN_DOWN'],
  ])('shows %s as %s', (state, availability) => {
    expect(availabilityFromState(state)).toBe(availability)
  })
})
