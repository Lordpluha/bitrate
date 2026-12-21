import { TestBed } from '@angular/core/testing'
import {
  type ListReportsQuery,
  type ModerationReport,
  ModerationReportRepository,
  type ReportDetail,
} from '@domain/moderation'
import { type BatchResult, DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GetReportUseCase } from './get-report.use-case'
import { ListReportsUseCase } from './list-reports.use-case'

const list = vi.fn<(query: ListReportsQuery) => Promise<Page<ModerationReport>>>()
const getById = vi.fn<(id: string) => Promise<ReportDetail>>()

class StubReportRepository extends ModerationReportRepository {
  override list(query: ListReportsQuery): Promise<Page<ModerationReport>> {
    return list(query)
  }

  override getById(id: string): Promise<ReportDetail> {
    return getById(id)
  }

  override setStatus(): Promise<ModerationReport> {
    throw new Error('not used')
  }

  override resolveMany(): Promise<BatchResult> {
    throw new Error('not used')
  }

  override dismissMany(): Promise<BatchResult> {
    throw new Error('not used')
  }
}

const report: ModerationReport = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  reporterId: null,
  entityType: 'track',
  entityId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  reason: 'spam',
  details: null,
  status: 'OPEN',
  resolvedAt: null,
  createdAt: new Date('2026-10-20T09:00:00.000Z'),
}

const page: Page<ModerationReport> = {
  items: [report],
  total: 1,
  page: 2,
  limit: DEFAULT_PAGE_SIZE,
}

describe('moderation report reads', () => {
  beforeEach(() => {
    list.mockReset().mockResolvedValue(page)
    getById.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ModerationReportRepository, useClass: StubReportRepository }],
    })
  })

  it('returns the report the repository finds by id', async () => {
    const detail: ReportDetail = { ...report, subject: null, siblingReports: [] }
    getById.mockResolvedValue(detail)

    expect(await TestBed.inject(GetReportUseCase).execute(report.id)).toBe(detail)
    expect(getById).toHaveBeenCalledWith(report.id)
  })

  it('lists one default-sized page with the given filter', async () => {
    const result = await TestBed.inject(ListReportsUseCase).execute({
      page: 2,
      filter: { status: 'OPEN', entityType: 'album' },
    })

    expect(result).toBe(page)
    expect(list).toHaveBeenCalledWith({
      page: 2,
      limit: DEFAULT_PAGE_SIZE,
      filter: { status: 'OPEN', entityType: 'album' },
    })
  })

  it('lists without narrowing when no filter is given', async () => {
    await TestBed.inject(ListReportsUseCase).execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })
})
