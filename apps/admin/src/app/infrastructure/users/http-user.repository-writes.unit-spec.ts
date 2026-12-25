import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ResourceWriteError } from '@domain/shared'
import { UserRepository } from '@domain/user'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpUserRepository } from './http-user.repository'

const BASE = `${ADMIN_API}/users`

const USER_ROW = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  username: 'listener',
  email: 'listener@example.com',
  emailVerifiedAt: '2026-09-02T10:00:00.000Z',
  createdAt: '2026-09-01T09:59:00.000Z',
  deletedAt: null,
}

describe('HttpUserRepository list and destructive writes', () => {
  let repository: UserRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UserRepository, useClass: HttpUserRepository },
      ],
    })

    repository = TestBed.inject(UserRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('lists users with paging and filter params and maps rows into the domain', async () => {
    const result = repository.list({
      page: 2,
      limit: 10,
      filter: { query: 'lis', status: 'deactivated', sort: { field: 'email', direction: 'asc' } },
    })

    const request = http.expectOne((req) => req.url === BASE)
    expect(request.request.method).toBe('GET')
    const params = request.request.params
    expect(params.get('page')).toBe('2')
    expect(params.get('limit')).toBe('10')
    expect(params.get('q')).toBe('lis')
    expect(params.get('status')).toBe('deactivated')
    expect(params.get('sort')).toBe('email')
    expect(params.get('order')).toBe('asc')
    request.flush({ data: [USER_ROW], total: 11, page: 2, limit: 10 })

    const page = await result
    expect(page).toMatchObject({ total: 11, page: 2, limit: 10 })
    expect(page.items).toHaveLength(1)
    expect(page.items[0]?.id).toBe(USER_ROW.id)
    expect(page.items[0]?.createdAt).toBeInstanceOf(Date)
    expect(page.items[0]).not.toHaveProperty('deletedAt')
  })

  it('rejects a list response that fails schema validation', async () => {
    const result = repository.list({ page: 1, filter: {} })

    http.expectOne((req) => req.url === BASE).flush({ data: [] })

    await expect(result).rejects.toThrow()
  })

  it('maps a 409 on deactivate to already-deactivated', async () => {
    const result = repository.deactivate({ id: 'u1' })

    http.expectOne(`${BASE}/u1`).flush(null, { status: 409, statusText: 'Conflict' })

    const error = await result.catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ResourceWriteError)
    expect(error).toMatchObject({ reason: 'already-deactivated' })
  })

  it('purges with a DELETE to the permanent route carrying the trimmed reason', async () => {
    const result = repository.purge({ id: 'u1', reason: '  gdpr request  ' })

    const request = http.expectOne(`${BASE}/u1/permanent`)
    expect(request.request.method).toBe('DELETE')
    expect(request.request.body).toEqual({ reason: 'gdpr request' })
    request.flush({})

    await expect(result).resolves.toBeUndefined()
  })

  it('maps a 404 on purge to not-found', async () => {
    const result = repository.purge({ id: 'u1' })

    http.expectOne(`${BASE}/u1/permanent`).flush(null, { status: 404, statusText: 'Not Found' })

    const error = await result.catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ResourceWriteError)
    expect(error).toMatchObject({ reason: 'not-found' })
  })

  it('maps a 409 on purge to not-deactivated', async () => {
    const result = repository.purge({ id: 'u1' })

    http.expectOne(`${BASE}/u1/permanent`).flush(null, { status: 409, statusText: 'Conflict' })

    await expect(result).rejects.toMatchObject({ reason: 'not-deactivated' })
  })
})
