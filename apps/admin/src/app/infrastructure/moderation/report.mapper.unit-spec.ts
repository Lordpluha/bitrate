import { describe, expect, it } from 'vitest'
import type { ReportDetailDto } from './report.dto'
import {
  toModerationReport,
  toReportDetail,
  toReportListFilters,
  toWireModerationEntityType,
} from './report.mapper'

const baseReport = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  reporterId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  entityType: 'track',
  entityId: '3f2504e0-4f89-41d3-9a0c-0305e82c3303',
  reason: 'Copyright',
  details: null,
  status: 'OPEN' as const,
  resolvedAt: null,
  createdAt: '2026-09-14T12:00:00.000Z',
}

describe('toReportDetail', () => {
  it('resolves the subject and maps its timestamps', () => {
    const dto: ReportDetailDto = {
      ...baseReport,
      subject: {
        kind: 'track',
        id: baseReport.entityId,
        title: 'Night Drive',
        deletedAt: '2026-09-10T08:00:00.000Z',
      },
      siblingReports: [],
    }

    const detail = toReportDetail(dto)

    expect(detail.subject?.deletedAt?.toISOString()).toBe('2026-09-10T08:00:00.000Z')
  })

  it('carries a null subject through untouched', () => {
    const dto: ReportDetailDto = { ...baseReport, subject: null, siblingReports: [] }

    expect(toReportDetail(dto).subject).toBeNull()
  })

  it('maps sibling reports the same way the queue does', () => {
    const dto: ReportDetailDto = {
      ...baseReport,
      subject: null,
      siblingReports: [
        {
          ...baseReport,
          id: '3f2504e0-4f89-41d3-9a0c-0305e82c3304',
          updatedAt: '2026-09-14T12:00:00.000Z',
        },
      ],
    }

    expect(toReportDetail(dto).siblingReports).toHaveLength(1)
  })
})

describe('toWireModerationEntityType', () => {
  it('is a direct pass-through, stated explicitly so a dropped member fails to compile', () => {
    expect(toWireModerationEntityType('track')).toBe('track')
    expect(toWireModerationEntityType('album')).toBe('album')
    expect(toWireModerationEntityType('user')).toBe('user')
  })
})

describe('toModerationReport', () => {
  it('keeps an unresolved report unresolved', () => {
    expect(toModerationReport(baseReport).resolvedAt).toBeNull()
  })

  it('turns the resolution timestamp into a date', () => {
    const report = toModerationReport({ ...baseReport, resolvedAt: '2026-09-15T08:00:00.000Z' })

    expect(report.resolvedAt).toEqual(new Date('2026-09-15T08:00:00.000Z'))
  })
})

describe('toReportDetail subject', () => {
  it('keeps a live subject without a deletion date', () => {
    const dto: ReportDetailDto = {
      ...baseReport,
      subject: { kind: 'track', id: baseReport.entityId, title: 'Night Drive', deletedAt: null },
      siblingReports: [],
    }

    expect(toReportDetail(dto).subject?.deletedAt).toBeNull()
  })
})

describe('toReportListFilters', () => {
  it('sends the status and entity type a filter sets', () => {
    expect(toReportListFilters({ status: 'REVIEWING', entityType: 'album' })).toMatchObject({
      status: 'REVIEWING',
      entityType: 'album',
    })
  })

  it('leaves sort and order unset when the filter has no sort', () => {
    const filters = toReportListFilters({})

    expect(filters['sort']).toBeUndefined()
    expect(filters['order']).toBeUndefined()
  })
})
