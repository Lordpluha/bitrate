import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { ModerationReportRepository } from '@domain/moderation'
import { moderationReport as report, StubReportRepository } from '@testing/moderation'
import { AdvanceReportUseCase } from './advance-report.use-case'

let reports: StubReportRepository

function create(): AdvanceReportUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ModerationReportRepository, useValue: reports }],
  })

  return TestBed.inject(AdvanceReportUseCase)
}

describe('AdvanceReportUseCase', () => {
  beforeEach(() => {
    reports = new StubReportRepository()
    reports.setStatusMock.mockImplementation(({ status }) => Promise.resolve(report({ status })))
  })

  it('moves a report to a new status', async () => {
    const moved = await create().execute({ report: report(), status: 'REVIEWING' })

    expect(reports.setStatusMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      status: 'REVIEWING',
    })
    expect(moved.status).toBe('REVIEWING')
  })

  it('does nothing when the report already holds that status', async () => {
    const current = report({ status: 'RESOLVED' })

    const result = await create().execute({ report: current, status: 'RESOLVED' })

    expect(reports.setStatusMock).not.toHaveBeenCalled()
    expect(result).toBe(current)
  })
})
