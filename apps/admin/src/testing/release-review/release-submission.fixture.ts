import type { ReleaseSubmission } from '@domain/release-review'

/** An EP waiting in the review queue. */
export function releaseSubmission(overrides: Partial<ReleaseSubmission> = {}): ReleaseSubmission {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Static Lines',
    kind: 'EP',
    status: 'SUBMITTED',
    coverUrl: null,
    submittedAt: new Date('2026-10-20T09:00:00.000Z'),
    updatedAt: new Date('2026-10-20T09:00:00.000Z'),
    artistId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
    artistUsername: 'kite.harbor',
    trackCount: 5,
    ...overrides,
  }
}
