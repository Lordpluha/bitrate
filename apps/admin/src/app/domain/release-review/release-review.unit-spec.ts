import { describe, expect, it } from 'vitest'
import {
  canDecideOnRelease,
  canRetryPublishing,
  canTakeDownRelease,
  type ReleaseSubmission,
  type ReviewedReleaseStatus,
} from './release-review'

function release(status: ReviewedReleaseStatus): ReleaseSubmission {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Night Drive',
    kind: 'SINGLE',
    status,
    coverUrl: null,
    submittedAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
    artistId: '9b2e1c4a-7d6f-4e3a-8c21-5f0a1b2c3d4e',
    artistUsername: 'dj-test',
    trackCount: 1,
  }
}

describe('canDecideOnRelease', () => {
  it('allows a SUBMITTED release', () => {
    expect(canDecideOnRelease(release('SUBMITTED'))).toEqual({ allowed: true })
  })

  it.each(['DRAFT', 'READY', 'REJECTED', 'RELEASED'] as const)(
    'refuses a %s release, naming it',
    (status) => {
      expect(canDecideOnRelease(release(status))).toEqual({
        allowed: false,
        reason: '"Night Drive" is not awaiting review.',
      })
    },
  )
})

describe('canRetryPublishing', () => {
  it('allows a release whose publishing failed', () => {
    expect(canRetryPublishing(release('PUBLISH_FAILED'))).toEqual({ allowed: true })
  })

  it.each(['PUBLISHING', 'SUBMITTED', 'RELEASED'] as const)(
    'refuses a %s release, naming it',
    (status) => {
      expect(canRetryPublishing(release(status))).toEqual({
        allowed: false,
        reason: 'Publishing "Night Drive" has not failed.',
      })
    },
  )
})

describe('canTakeDownRelease', () => {
  it.each(['RELEASED', 'UNPUBLISHED'] as const)('allows a %s release', (status) => {
    expect(canTakeDownRelease(release(status))).toEqual({ allowed: true })
  })

  it.each(['SUBMITTED', 'SCHEDULED', 'PUBLISH_FAILED'] as const)(
    'refuses a %s release, naming it',
    (status) => {
      expect(canTakeDownRelease(release(status))).toEqual({
        allowed: false,
        reason: '"Night Drive" is not live on Bitrate.',
      })
    },
  )
})
