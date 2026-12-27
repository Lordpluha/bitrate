import { TestBed } from '@angular/core/testing'
import { type ModerationReport, ModerationReportRepository } from '@domain/moderation'
import { ActionNotAllowedError, type BatchResult } from '@domain/shared'
import { moderationReport, StubReportRepository } from '@testing/moderation'
import { beforeEach, describe, expect, it } from 'vitest'
import { AdvanceReportsBatchUseCase } from './advance-reports-batch.use-case'

/** An open report whose entity type is spelled in lower case. */
const report = (overrides: Partial<ModerationReport> = {}) =>
  moderationReport({ entityType: 'track', ...overrides })

const RESULT: BatchResult = { items: [], succeeded: 0, failed: 0 }

describe('AdvanceReportsBatchUseCase', () => {
  let reports: StubReportRepository
  let useCase: AdvanceReportsBatchUseCase

  beforeEach(() => {
    reports = new StubReportRepository()
    reports.resolveManyMock.mockResolvedValue(RESULT)
    reports.dismissManyMock.mockResolvedValue(RESULT)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ModerationReportRepository, useValue: reports }],
    })
    useCase = TestBed.inject(AdvanceReportsBatchUseCase)
  })

  it('resolves every selected report in one request', async () => {
    const result = await useCase.execute({
      reports: [report({ id: 'a' }), report({ id: 'b' })],
      action: 'resolve',
    })

    expect(reports.resolveManyMock).toHaveBeenCalledWith(['a', 'b'])
    expect(reports.dismissManyMock).not.toHaveBeenCalled()
    expect(result).toBe(RESULT)
  })

  it('dismisses every selected report in one request', async () => {
    await useCase.execute({ reports: [report({ id: 'a' })], action: 'dismiss' })

    expect(reports.dismissManyMock).toHaveBeenCalledWith(['a'])
    expect(reports.resolveManyMock).not.toHaveBeenCalled()
  })

  it('refuses an empty selection and more than 100 rows', () => {
    expect(() => useCase.execute({ reports: [], action: 'resolve' })).toThrow(ActionNotAllowedError)
    const many = Array.from({ length: 101 }, (_, i) => report({ id: `r${i}` }))
    expect(() => useCase.execute({ reports: many, action: 'dismiss' })).toThrow(
      ActionNotAllowedError,
    )
  })

  it('accepts exactly 100 rows', async () => {
    const many = Array.from({ length: 100 }, (_, i) => report({ id: `r${i}` }))

    await expect(useCase.execute({ reports: many, action: 'resolve' })).resolves.toBe(RESULT)
    expect(reports.resolveManyMock).toHaveBeenCalledWith(many.map((row) => row.id))
  })
})
