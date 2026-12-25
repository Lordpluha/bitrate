import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ArtistRepository } from '@domain/artist'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpArtistRepository } from './http-artist.repository'

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

const ARTIST_RESPONSE = {
  id: ID,
  username: 'dj-test',
  email: 'dj@example.com',
  verified: true,
  promotionEnabled: false,
  monthlyListeners: 1200,
  country: 'UA',
  createdAt: '2026-09-01T00:00:00.000Z',
  deletedAt: null,
}

describe('HttpArtistRepository.setVerification', () => {
  let repository: ArtistRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ArtistRepository, useClass: HttpArtistRepository },
      ],
    })

    repository = TestBed.inject(ArtistRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('patches the verification flag and resolves the updated artist', async () => {
    const updated = repository.setVerification({ id: ID, verified: true })

    const request = http.expectOne(`${ADMIN_API}/artists/${ID}/verification`)
    expect(request.request.method).toBe('PATCH')
    expect(request.request.body).toEqual({ verified: true })
    request.flush(ARTIST_RESPONSE)

    await expect(updated).resolves.toMatchObject({ id: ID, username: 'dj-test', verified: true })
  })

  it('sends an explicit false when revoking verification', async () => {
    const updated = repository.setVerification({ id: ID, verified: false })

    const request = http.expectOne(`${ADMIN_API}/artists/${ID}/verification`)
    expect(request.request.body).toEqual({ verified: false })
    request.flush({ ...ARTIST_RESPONSE, verified: false })

    await expect(updated).resolves.toMatchObject({ verified: false })
  })

  it('rejects a response that fails schema validation', async () => {
    const updated = repository.setVerification({ id: ID, verified: true })

    http.expectOne(`${ADMIN_API}/artists/${ID}/verification`).flush({ id: ID })

    await expect(updated).rejects.toThrow()
  })
})
