import { type HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ReleaseChangeRepository } from '@domain/release-review'
import { ADMIN_API } from '@infrastructure/http/api.config'
import { HttpReleaseChangeRepository } from '@infrastructure/release-review/http-release-change.repository'

export const CHANGES_BASE = `${ADMIN_API}/release-changes`
export const REQUEST_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
export const CHANGE_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3305'

export const CHANGE_REQUEST_RESPONSE = {
  id: REQUEST_ID,
  releaseId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  message: 'Fix the title',
  closedAt: null,
  createdAt: '2026-09-14T12:00:00.000Z',
  release: {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
    title: 'Night Drive',
    cover: null,
    status: 'RELEASED',
    unpublishedBy: null,
    artistId: '3f2504e0-4f89-41d3-9a0c-0305e82c3303',
    artistUsername: 'artist',
  },
  changes: [
    {
      id: CHANGE_ID,
      requestId: REQUEST_ID,
      field: 'RELEASE_TITLE',
      recordingId: null,
      previousValue: 'Night Drve',
      proposedValue: 'Night Drive',
      status: 'PENDING',
      reason: null,
      decidedAt: null,
      createdAt: '2026-09-14T12:00:00.000Z',
      reviewerUsername: null,
    },
  ],
}

export type ReleaseChangeHarness = {
  repository: ReleaseChangeRepository
  http: HttpTestingController
}

/** A fresh TestBed with the HTTP adapter bound to its port and a controllable backend. */
export function setUpReleaseChangeRepository(
  interceptors: HttpInterceptorFn[] = [],
): ReleaseChangeHarness {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors(interceptors)),
      provideHttpClientTesting(),
      { provide: ReleaseChangeRepository, useClass: HttpReleaseChangeRepository },
    ],
  })

  return {
    repository: TestBed.inject(ReleaseChangeRepository),
    http: TestBed.inject(HttpTestingController),
  }
}
