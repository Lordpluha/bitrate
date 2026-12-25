import { describe, expect, it } from 'vitest'
import {
  artistReleaseChangeListSchema,
  releaseChangeRequestSchema,
} from './changes.schema'

const createdAt = '2026-10-05T16:50:30.366+02:00'

const change = {
  id: '019a0000-0000-7000-8000-000000000400',
  requestId: '019a0000-0000-7000-8000-000000000300',
  field: 'RECORDING_TITLE',
  recordingId: '019a0000-0000-7000-8000-000000000500',
  previousValue: 'Old title',
  proposedValue: 'New title',
  status: 'REJECTED',
  reason: 'Typo',
  decidedAt: '2026-10-06T09:00:00Z',
  createdAt,
}

const request = {
  id: '019a0000-0000-7000-8000-000000000300',
  releaseId: '019a0000-0000-7000-8000-000000000200',
  message: 'Please fix the titles',
  closedAt: null,
  createdAt,
  changes: [change],
}

describe('artistReleaseChangeListSchema', () => {
  it('keeps every change field with the reviewer message', () => {
    const list = { data: [{ ...change, reviewerMessage: 'Fixed spelling' }] }
    expect(artistReleaseChangeListSchema.parse(list)).toEqual(list)
  })

  it('rejects a change without a reviewer message', () => {
    expect(
      artistReleaseChangeListSchema.safeParse({ data: [change] }).success,
    ).toBe(false)
  })

  it('rejects a body without the change list', () => {
    expect(artistReleaseChangeListSchema.safeParse({}).success).toBe(false)
  })
})

describe('releaseChangeRequestSchema', () => {
  it('keeps the request and its changes, timestamps with an offset included', () => {
    expect(releaseChangeRequestSchema.parse(request)).toEqual(request)
  })

  it('accepts a request with several changes', () => {
    const several = {
      ...request,
      changes: [change, { ...change, id: request.id }],
    }
    expect(releaseChangeRequestSchema.parse(several)).toEqual(several)
  })

  it('rejects a request without changes', () => {
    expect(
      releaseChangeRequestSchema.safeParse({ ...request, changes: [] }).success,
    ).toBe(false)
  })

  it('rejects a change that is not a change', () => {
    const broken = { ...request, changes: [{ id: change.id }] }
    expect(releaseChangeRequestSchema.safeParse(broken).success).toBe(false)
  })

  it('rejects a body without request fields', () => {
    expect(releaseChangeRequestSchema.safeParse({}).success).toBe(false)
  })
})
