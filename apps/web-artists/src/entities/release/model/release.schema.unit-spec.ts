import { releaseStatuses } from '@shared/constants/releaseStatuses'
import { describe, expect, it } from 'vitest'
import {
  releaseStatusLabels,
  releaseSummarySchema,
  releaseTypeLabels,
  releaseTypes,
} from './release.schema'

const summary = {
  id: '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d',
  title: 'Night Drive',
  type: 'ALBUM',
  status: 'SCHEDULED',
  upc: '123456789012',
  scheduledAt: '2026-03-01T10:00:00.000Z',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
}

const OFFSET_TIME = '2026-01-01T12:00:00+02:00'

describe('release labels', () => {
  it('labels every release type', () => {
    expect(Object.keys(releaseTypeLabels).sort()).toEqual(
      [...releaseTypes].sort(),
    )
  })

  it('labels every release status', () => {
    expect(Object.keys(releaseStatusLabels).sort()).toEqual(
      [...releaseStatuses].sort(),
    )
  })
})

describe('releaseSummarySchema', () => {
  it('accepts a summary with UTC timestamps', () => {
    expect(releaseSummarySchema.parse(summary)).toEqual(summary)
  })

  it.each(['scheduledAt', 'createdAt', 'updatedAt'])(
    'accepts %s with a time zone offset',
    (field) => {
      const value = { ...summary, [field]: OFFSET_TIME }
      expect(releaseSummarySchema.parse(value)).toEqual(value)
    },
  )

  it('refuses a timestamp that is not a date-time', () => {
    expect(
      releaseSummarySchema.safeParse({ ...summary, createdAt: '2026-01-01' })
        .success,
    ).toBe(false)
  })
})
