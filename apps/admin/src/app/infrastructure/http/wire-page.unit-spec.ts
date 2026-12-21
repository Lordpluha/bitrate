import { HttpClient, provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as z from 'zod'
import { buildFilterParams, fetchPage } from './wire-page'

const URL = '/api/v1/admin/users'
const schema = z.object({
  data: z.array(z.string()),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
})

describe('buildFilterParams', () => {
  it('drops unset and empty filters and stringifies the rest', () => {
    expect(buildFilterParams({ query: '', status: undefined, page: 0, active: false })).toEqual({
      page: '0',
      active: 'false',
    })
  })
})

describe('fetchPage', () => {
  let client: HttpClient
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    client = TestBed.inject(HttpClient)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  const load = (limit?: number) =>
    fetchPage({
      http: client,
      url: URL,
      page: 2,
      limit,
      filters: { query: 'ann', status: '' },
      schema,
      toDomain: (dto: string) => dto.toUpperCase(),
    })

  it('leaves the limit to the server when none is given', async () => {
    const result = load()

    const request = http.expectOne((candidate) => candidate.url === URL)
    expect(request.request.params.has('limit')).toBe(false)
    expect(request.request.params.get('page')).toBe('2')
    expect(request.request.params.get('query')).toBe('ann')
    expect(request.request.params.has('status')).toBe(false)
    request.flush({ data: ['a'], total: 1, page: 2, limit: 20 })

    await expect(result).resolves.toEqual({ items: ['A'], total: 1, page: 2, limit: 20 })
  })

  it('sends the limit when one is given', async () => {
    const result = load(50)

    const request = http.expectOne((candidate) => candidate.url === URL)
    expect(request.request.params.get('limit')).toBe('50')
    request.flush({ data: [], total: 0, page: 2, limit: 50 })

    await expect(result).resolves.toMatchObject({ items: [], limit: 50 })
  })
})
