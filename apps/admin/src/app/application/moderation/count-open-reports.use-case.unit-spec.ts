import { TestBed } from '@angular/core/testing'
import { describe, expect, it } from 'vitest'
import { ModerationReportRepository } from '@domain/moderation'
import { StubReportRepository } from '@testing/moderation'
import { CountOpenReportsUseCase } from './count-open-reports.use-case'

describe('CountOpenReportsUseCase', () => {
  it('counts the open reports naming one kind of content', async () => {
    const reports = new StubReportRepository()
    reports.listMock.mockResolvedValue({ items: [], total: 2, page: 1, limit: 1 })
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: ModerationReportRepository, useValue: reports }],
    })

    expect(await TestBed.inject(CountOpenReportsUseCase).execute('album')).toBe(2)
    expect(reports.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { status: 'OPEN', entityType: 'album' },
    })
  })
})
