import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { type ModerationReport, ModerationReportRepository } from '@domain/moderation'
import type { Page } from '@domain/shared'
import { moderationReport, StubReportRepository } from '@testing/moderation'
import { GetReportQueueStatsUseCase } from './get-report-queue-stats.use-case'

/** An open report whose entity type is spelled in lower case. */
const report = (overrides: Partial<ModerationReport> = {}) =>
  moderationReport({ entityType: 'track', ...overrides })

function page(total: number, items: ModerationReport[] = []): Page<ModerationReport> {
  return { items, total, page: 1, limit: 1 }
}

let reports: StubReportRepository

function create(): GetReportQueueStatsUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ModerationReportRepository, useValue: reports }],
  })
  return TestBed.inject(GetReportQueueStatsUseCase)
}

describe('GetReportQueueStatsUseCase', () => {
  beforeEach(() => {
    reports = new StubReportRepository()
  })

  it('counts open and reviewing reports and dates the oldest open one', async () => {
    const oldest = report({ createdAt: new Date('2026-10-20T03:00:00.000Z') })
    reports.listMock.mockImplementation(({ filter }) =>
      Promise.resolve(filter.status === 'OPEN' ? page(12, [oldest]) : page(4)),
    )

    const stats = await create().execute()

    expect(stats).toEqual({
      open: 12,
      reviewing: 4,
      oldestOpenAt: new Date('2026-10-20T03:00:00.000Z'),
    })
  })

  it('asks for one row of each, the open one oldest first', async () => {
    reports.listMock.mockResolvedValue(page(0))

    await create().execute()

    expect(reports.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { status: 'OPEN', sort: { field: 'createdAt', direction: 'asc' } },
    })
    expect(reports.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { status: 'REVIEWING' },
    })
  })

  it('has no oldest date when nothing is open', async () => {
    reports.listMock.mockResolvedValue(page(0))

    expect((await create().execute()).oldestOpenAt).toBeNull()
  })

  it('fails when either count fails, rather than showing half the figures', async () => {
    reports.listMock.mockImplementation(({ filter }) =>
      filter.status === 'REVIEWING' ? Promise.reject(new Error('down')) : Promise.resolve(page(3)),
    )

    await expect(create().execute()).rejects.toThrow('down')
  })
})
