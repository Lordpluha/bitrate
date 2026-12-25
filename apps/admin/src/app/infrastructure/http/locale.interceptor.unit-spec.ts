import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { LOCALE_STORAGE_KEY } from '@domain/locale'
import { firstValueFrom } from 'rxjs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { localeInterceptor } from './locale.interceptor'

const URL = '/api/v1/admin/users'

describe('localeInterceptor', () => {
  let client: HttpClient
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([localeInterceptor])),
        provideHttpClientTesting(),
      ],
    })
    client = TestBed.inject(HttpClient)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    http.verify()
    localStorage.removeItem(LOCALE_STORAGE_KEY)
  })

  async function acceptLanguage(): Promise<string | null> {
    const result = firstValueFrom(client.get(URL))
    const request = http.expectOne(URL)
    const header = request.request.headers.get('Accept-Language')
    request.flush({})
    await result
    return header
  }

  it('tags requests with the persisted interface language', async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'uk')

    expect(await acceptLanguage()).toBe('uk-UA')
  })

  it('falls back to English when nothing is persisted', async () => {
    expect(await acceptLanguage()).toBe('en-US')
  })
})
