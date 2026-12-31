import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { EncryptionKeyMissingError, TrackReencryptionRepository } from '@domain/track'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpTrackReencryptionRepository } from './http-track-reencryption.repository'

const URL = `${ADMIN_API}/tracks/reencrypt`

describe('HttpTrackReencryptionRepository', () => {
  let repository: TrackReencryptionRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TrackReencryptionRepository, useClass: HttpTrackReencryptionRepository },
      ],
    })
    repository = TestBed.inject(TrackReencryptionRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('reads the number of unencrypted tracks', async () => {
    const done = repository.countRemaining()

    const request = http.expectOne(URL)
    expect(request.request.method).toBe('GET')
    request.flush({ remaining: 140 })

    await expect(done).resolves.toBe(140)
  })

  it('posts the batch size and returns what the API queued', async () => {
    const done = repository.queueBatch(25)

    const request = http.expectOne(URL)
    expect(request.request.method).toBe('POST')
    expect(request.request.body).toEqual({ limit: 25 })
    request.flush({ queued: 24, skipped: 1, remaining: 140 })

    await expect(done).resolves.toEqual({ queued: 24, skipped: 1, remaining: 140 })
  })

  it('names the missing encryption key behind a 409', async () => {
    const done = repository.queueBatch(25)
    http.expectOne(URL).flush(null, { status: 409, statusText: 'Conflict' })

    await expect(done).rejects.toThrow(EncryptionKeyMissingError)
  })

  it('passes any other failure through', async () => {
    const done = repository.queueBatch(25)
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Server Error' })

    await expect(done).rejects.toMatchObject({ status: 500 })
  })
})
