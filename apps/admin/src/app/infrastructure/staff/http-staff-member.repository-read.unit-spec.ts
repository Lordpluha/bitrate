import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { StaffRepository } from '@domain/staff'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpStaffRepository } from './http-staff-member.repository'

const BASE = `${ADMIN_API}/staff`

const STAFF_RESPONSE = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  email: 'ops@bitrate.me',
  username: 'ops',
  role: {
    id: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
    name: 'MODERATOR',
    permissions: ['reports:read'],
  },
  permissions: ['reports:read'],
  deletedAt: null,
  createdAt: '2026-09-01T00:00:00.000Z',
}

const PAGE_RESPONSE = { data: [STAFF_RESPONSE], total: 1, page: 2, limit: 10 }

describe('HttpStaffRepository reads', () => {
  let repository: StaffRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: StaffRepository, useClass: HttpStaffRepository },
      ],
    })

    repository = TestBed.inject(StaffRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('lists a page without sort params when no filter is given', async () => {
    const listed = repository.list({ page: 2, limit: 10 })

    const request = http.expectOne((req) => req.url === BASE)
    expect(request.request.params.get('page')).toBe('2')
    expect(request.request.params.get('limit')).toBe('10')
    expect(request.request.params.has('sort')).toBe(false)
    expect(request.request.params.has('order')).toBe(false)
    request.flush(PAGE_RESPONSE)

    const page = await listed
    expect(page).toMatchObject({ total: 1, page: 2, limit: 10 })
    expect(page.items[0]).toMatchObject({ id: STAFF_RESPONSE.id, username: 'ops' })
  })

  it('sends the sort column and direction on the wire', async () => {
    const listed = repository.list({
      page: 1,
      filter: { sort: { field: 'createdAt', direction: 'desc' } },
    })

    const request = http.expectOne((req) => req.url === BASE)
    expect(request.request.params.get('sort')).toBe('createdAt')
    expect(request.request.params.get('order')).toBe('desc')
    request.flush(PAGE_RESPONSE)

    await expect(listed).resolves.toMatchObject({ total: 1 })
  })

  it('loads one operator by id and maps it into the domain', async () => {
    const loaded = repository.get(STAFF_RESPONSE.id)

    http.expectOne(`${BASE}/${STAFF_RESPONSE.id}`).flush(STAFF_RESPONSE)

    const member = await loaded
    expect(member).toMatchObject({ id: STAFF_RESPONSE.id, email: 'ops@bitrate.me' })
    expect(member.createdAt).toEqual(new Date(STAFF_RESPONSE.createdAt))
  })
})
