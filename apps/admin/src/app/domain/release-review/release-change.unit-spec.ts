import { describe, expect, it } from 'vitest'
import { canDecideChange, type ReleaseChange, type ReleaseChangeStatus } from './release-change'

function change(status: ReleaseChangeStatus): ReleaseChange {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    field: 'RELEASE_TITLE',
    recordingId: null,
    previousValue: 'Night Drive',
    proposedValue: 'Night Drive (Remastered)',
    status,
    reason: null,
    decidedAt: null,
    reviewerUsername: null,
  }
}

describe('canDecideChange', () => {
  it('allows a pending change', () => {
    expect(canDecideChange(change('PENDING'))).toEqual({ allowed: true })
  })

  it.each(['APPROVED', 'REJECTED', 'WITHDRAWN', 'CANCELLED'] as const)(
    'refuses a %s change, with a reason',
    (status) => {
      expect(canDecideChange(change(status))).toEqual({
        allowed: false,
        reason: 'This change is no longer awaiting review.',
      })
    },
  )
})
