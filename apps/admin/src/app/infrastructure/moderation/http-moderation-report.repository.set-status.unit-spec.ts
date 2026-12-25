import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ModerationReportRepository } from '@domain/moderation'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpModerationReportRepository } from './http-moderation-report.repository'

const BASE = `${ADMIN_API}/moderation/reports`
const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

const REPORT_RESPONSE = {
  id: ID,
  reporterId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  entityType: 'track',
  entityId: '3f2504e0-4f89-41d3-9a0c-0305e82c3303',
  reason: 'Copyright',
  details: null,
  status: 'RESOLVED',
  resolvedAt: '2026-09-15T08:00:00.000Z',
  createdAt: '2026-09-14T12:00:00.000Z',
}

describe('HttpModerationReportRepository.setStatus', () => {
  let repository: ModerationReportRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ModerationReportRepository, useClass: HttpModerationReportRepository },
      ],
    })

    repository = TestBed.inject(ModerationReportRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('patches the report with the wire status and maps the updated report', async () => {
    const result = repository.setStatus({ id: ID, status: 'RESOLVED' })

    const request = http.expectOne(`${BASE}/${ID}`)
    expect(request.request.method).toBe('PATCH')
    expect(request.request.body).toEqual({ status: 'RESOLVED' })
    request.flush(REPORT_RESPONSE)

    const report = await result
    expect(report).toMatchObject({ id: ID, status: 'RESOLVED' })
    expect(report.resolvedAt).toEqual(new Date('2026-09-15T08:00:00.000Z'))
  })
})
