import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { AuditRepository } from '@domain/audit'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpAuditRepository } from './http-audit.repository'

const BASE = `${ADMIN_API}/audit`
const ENTITY_ID = '9f2504e0-4f89-41d3-9a0c-0305e82c3302'

const ENTRY_RESPONSE = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  action: 'track.take-down',
  entityType: 'track',
  entityId: ENTITY_ID,
  actorUsername: 'admin',
  ipAddress: '127.0.0.1',
  createdAt: '2026-09-01T00:00:00.000Z',
}

describe('HttpAuditRepository.list', () => {
  let repository: AuditRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuditRepository, useClass: HttpAuditRepository },
      ],
    })

    repository = TestBed.inject(AuditRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('sends the entity filters, sort and order, and maps the rows', async () => {
    const page = repository.list({
      page: 3,
      limit: 25,
      filter: {
        entityType: 'track',
        entityId: ENTITY_ID,
        sort: { field: 'createdAt', direction: 'asc' },
      },
    })

    const request = http.expectOne((candidate) => candidate.url === BASE)
    const params = request.request.params
    expect(params.get('page')).toBe('3')
    expect(params.get('limit')).toBe('25')
    expect(params.get('entityType')).toBe('track')
    expect(params.get('entityId')).toBe(ENTITY_ID)
    expect(params.get('sort')).toBe('createdAt')
    expect(params.get('order')).toBe('asc')
    request.flush({ data: [ENTRY_RESPONSE], total: 1, page: 3, limit: 25 })

    const result = await page
    expect(result.total).toBe(1)
    expect(result.items[0]).toEqual({
      id: ENTRY_RESPONSE.id,
      action: 'track.take-down',
      entityType: 'track',
      entityId: ENTITY_ID,
      actorUsername: 'admin',
      ipAddress: '127.0.0.1',
      createdAt: new Date('2026-09-01T00:00:00.000Z'),
    })
  })

  it('sends neither sort nor order when no sort is set', async () => {
    const page = repository.list({ page: 1, filter: {} })

    const request = http.expectOne((candidate) => candidate.url === BASE)
    expect(request.request.params.has('sort')).toBe(false)
    expect(request.request.params.has('order')).toBe(false)
    expect(request.request.params.has('entityType')).toBe(false)
    request.flush({ data: [], total: 0, page: 1, limit: 20 })

    await expect(page).resolves.toMatchObject({ items: [], total: 0 })
  })
})
