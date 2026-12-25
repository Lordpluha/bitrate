import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { TrackRepository } from '@domain/track'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpTrackRepository } from './http-track.repository'

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const REPROCESS_URL = `${ADMIN_API}/tracks/${ID}/reprocess`

describe('HttpTrackRepository.reprocess', () => {
  let repository: TrackRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TrackRepository, useClass: HttpTrackRepository },
      ],
    })

    repository = TestBed.inject(TrackRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('posts to the reprocess route and resolves once the API accepts', async () => {
    const done = repository.reprocess(ID)

    const request = http.expectOne(REPROCESS_URL)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({})
    request.flush(null)

    await expect(done).resolves.toBeUndefined()
  })

  it('rejects when the API refuses the reprocess request', async () => {
    const done = repository.reprocess(ID)

    http.expectOne(REPROCESS_URL).flush(null, { status: 409, statusText: 'Conflict' })

    await expect(done).rejects.toThrow()
  })
})
