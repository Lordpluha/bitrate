import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { firstValueFrom } from 'rxjs'
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { ADMIN_API, API_BASE_URL } from './api.config'
import { authInterceptor } from './auth.interceptor'

const USERS = `${ADMIN_API}/users`
const REFRESH = `${API_BASE_URL}/api/v1/admin/auth/refresh`
const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' }

describe('authInterceptor', () => {
  let client: HttpClient
  let http: HttpTestingController
  let navigate: MockInstance<Router['navigate']>

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    })
    client = TestBed.inject(HttpClient)
    http = TestBed.inject(HttpTestingController)
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
  })

  afterEach(() => {
    http.verify()
    vi.restoreAllMocks()
  })

  it('sends every request with credentials so the session cookies travel', async () => {
    const result = firstValueFrom(client.get(USERS))

    const request = http.expectOne(USERS)
    expect(request.request.withCredentials).toBe(true)
    request.flush({ ok: true })

    await expect(result).resolves.toEqual({ ok: true })
  })

  it('refreshes once on a 401 and replays the original request', async () => {
    const result = firstValueFrom(client.get(USERS))

    http.expectOne(USERS).flush(null, UNAUTHORIZED)
    const refresh = http.expectOne(REFRESH)
    expect(refresh.request.method).toBe('POST')
    expect(refresh.request.withCredentials).toBe(true)
    refresh.flush({})
    http.expectOne(USERS).flush({ ok: true })

    await expect(result).resolves.toEqual({ ok: true })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('sends the operator to the login page when the refresh fails', async () => {
    const result = firstValueFrom(client.get(USERS)).catch((caught: unknown) => caught)

    http.expectOne(USERS).flush(null, UNAUTHORIZED)
    http.expectOne(REFRESH).flush(null, UNAUTHORIZED)

    const error = await result
    expect(error).toBeInstanceOf(HttpErrorResponse)
    expect((error as HttpErrorResponse).url).toBe(REFRESH)
    expect(navigate).toHaveBeenCalledWith(['/login'])
  })

  it('passes any other error through untouched, without refreshing', async () => {
    const result = firstValueFrom(client.get(USERS)).catch((caught: unknown) => caught)

    http.expectOne(USERS).flush(null, { status: 500, statusText: 'Server Error' })

    const error = await result
    expect(error).toBeInstanceOf(HttpErrorResponse)
    expect((error as HttpErrorResponse).status).toBe(500)
    http.expectNone(REFRESH)
  })

  it.each(['login', 'refresh', 'logout'])(
    'treats a 401 from auth/%s as the answer, not a reason to refresh',
    async (endpoint) => {
      const url = `${ADMIN_API}/auth/${endpoint}`
      const result = firstValueFrom(client.post(url, {})).catch((caught: unknown) => caught)

      const request = http.expectOne(url)
      expect(request.request.withCredentials).toBe(true)
      request.flush(null, UNAUTHORIZED)

      const error = await result
      expect((error as HttpErrorResponse).status).toBe(401)
      expect(navigate).not.toHaveBeenCalled()
    },
  )
})
