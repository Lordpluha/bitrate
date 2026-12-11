import { TestBed } from '@angular/core/testing'
import { type OverviewReportsByType, OverviewRepository } from '@domain/overview'
import { StubOverviewRepository } from '@testing/overview'
import { beforeEach, describe, expect, it } from 'vitest'
import { GetOverviewReportsByTypeUseCase } from './get-overview-reports-by-type.use-case'

let overviews: StubOverviewRepository

function reportsByType(): OverviewReportsByType {
  return {
    from: new Date('2026-09-11T00:00:00.000Z'),
    to: new Date('2026-09-17T00:00:00.000Z'),
    days: 7,
    dates: [],
    series: [],
    total: 0,
  }
}

function create(): GetOverviewReportsByTypeUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: OverviewRepository, useValue: overviews }],
  })

  return TestBed.inject(GetOverviewReportsByTypeUseCase)
}

describe('GetOverviewReportsByTypeUseCase', () => {
  beforeEach(() => {
    overviews = new StubOverviewRepository()
  })

  it('passes the requested window through to the repository', async () => {
    const result = reportsByType()
    overviews.getReportsByTypeMock.mockResolvedValue(result)

    const response = await create().execute(7)

    expect(overviews.getReportsByTypeMock).toHaveBeenCalledWith(7)
    expect(response).toBe(result)
  })

  it('propagates a repository rejection instead of swallowing it', async () => {
    overviews.getReportsByTypeMock.mockRejectedValue(new Error('network down'))

    await expect(create().execute(30)).rejects.toThrow('network down')
  })
})
