import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { PlaylistRepository } from '@domain/playlist'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_API } from '../http/api.config'
import { HttpPlaylistRepository } from './http-playlist.repository'

const BASE = `${ADMIN_API}/playlists`

describe('HttpPlaylistRepository.list without filters', () => {
  let repository: PlaylistRepository
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PlaylistRepository, useClass: HttpPlaylistRepository },
      ],
    })

    repository = TestBed.inject(PlaylistRepository)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('sends only the page when no filter or sort is chosen', async () => {
    const page = repository.list({ page: 1, filter: {} })

    const request = http.expectOne((candidate) => candidate.url === BASE)
    expect(request.request.params.keys()).toEqual(['page'])
    request.flush({ data: [], total: 0, page: 1, limit: 20 })

    await expect(page).resolves.toMatchObject({ items: [], total: 0 })
  })
})
