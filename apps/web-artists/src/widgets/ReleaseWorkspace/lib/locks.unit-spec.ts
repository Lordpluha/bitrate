import type { ReleaseWorkspace } from '@entities/release'
import { describe, expect, it } from 'vitest'
import { editLockReason } from './locks'

type Status = ReleaseWorkspace['status']

describe('editLockReason', () => {
  it('leaves a draft editable', () => {
    expect(editLockReason('DRAFT')).toBeNull()
  })

  it.each<[Status, string]>([
    ['SUBMITTED', 'workspace.lock.submitted'],
    ['REJECTED', 'workspace.lock.rejected'],
    ['READY', 'workspace.lock.approved'],
    ['SCHEDULED', 'workspace.lock.approved'],
    ['PUBLISHING', 'workspace.lock.approved'],
    ['PUBLISH_FAILED', 'workspace.lock.approved'],
    ['RELEASED', 'workspace.lock.released'],
    ['UNPUBLISHED', 'workspace.lock.released'],
  ])('locks a %s release with %s', (status, reason) => {
    expect(editLockReason(status)).toBe(reason)
  })
})
