import { describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { trackListRawWhere } from './track-list.where'

/** The SQL text with whitespace collapsed, so assertions ignore template indentation. */
const sqlOf = (fragment: Prisma.Sql) => fragment.sql.replace(/\s+/g, ' ').trim()

describe('trackListRawWhere', () => {
  it('keeps only live tracks by default', () => {
    const where = trackListRawWhere({})

    expect(sqlOf(where)).toBe('WHERE TRUE AND "deletedAt" IS NULL')
    expect(where.values).toEqual([])
  })

  it('keeps only live tracks for the active status', () => {
    expect(sqlOf(trackListRawWhere({ status: 'active' }))).toBe(
      'WHERE TRUE AND "deletedAt" IS NULL',
    )
  })

  it('keeps only deactivated tracks for the deactivated status', () => {
    expect(sqlOf(trackListRawWhere({ status: 'deactivated' }))).toBe(
      'WHERE TRUE AND "deletedAt" IS NOT NULL',
    )
  })

  it('applies no deletion filter for the all status', () => {
    expect(sqlOf(trackListRawWhere({ status: 'all' }))).toBe('WHERE TRUE')
  })

  it('binds the processing status and a case-insensitive title search as parameters', () => {
    const where = trackListRawWhere({ status: 'all', processingStatus: 'READY', q: 'dawn' })

    expect(sqlOf(where)).toBe(
      'WHERE TRUE AND "processingStatus" = ?::"TrackProcessingStatus" AND title ILIKE ?',
    )
    expect(where.values).toEqual(['READY', '%dawn%'])
  })
})
