import { HttpClient, provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fetchCsv } from './csv-download'

const URL = '/api/v1/admin/users/export.csv'

describe('fetchCsv', () => {
  let client: HttpClient
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    client = TestBed.inject(HttpClient)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('rejects an export that came back without a body', async () => {
    const result = fetchCsv({ http: client, url: URL, filters: {}, fallbackFilename: 'users.csv' })

    http.expectOne(URL).flush(null)

    await expect(result).rejects.toThrow('The CSV export came back empty.')
  })

  it('falls back to the given filename when the header is unreadable', async () => {
    const result = fetchCsv({ http: client, url: URL, filters: {}, fallbackFilename: 'users.csv' })

    http.expectOne(URL).flush(new Blob(['id\r\n'], { type: 'text/csv' }))

    await expect(result).resolves.toMatchObject({ filename: 'users.csv', truncated: false })
  })
})
