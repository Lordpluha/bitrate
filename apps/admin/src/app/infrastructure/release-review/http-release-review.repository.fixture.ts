import { HttpClient, provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ReleaseReviewRepository } from '@domain/release-review'
import { type Observable, throwError } from 'rxjs'
import { ADMIN_API } from '../http/api.config'
import { HttpReleaseReviewRepository } from './http-release-review.repository'
import { RELEASE_ID, REVIEW_RESPONSE } from './release-review.mapper.fixture'

export const RELEASES_BASE = `${ADMIN_API}/releases`

export const DECISION_RESPONSE = {
  release: { id: RELEASE_ID, status: 'READY', updatedAt: '2026-09-15T10:00:00.000Z' },
  review: REVIEW_RESPONSE,
}

export const RETRIED_RESPONSE = { id: RELEASE_ID, status: 'PUBLISHING' }

export type ReleaseReviewHarness = {
  repository: ReleaseReviewRepository
  http: HttpTestingController
}

/** A fresh TestBed with the HTTP adapter bound to its port and a controllable backend. */
export function setUpReleaseReviewRepository(): ReleaseReviewHarness {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ReleaseReviewRepository, useClass: HttpReleaseReviewRepository },
    ],
  })

  return {
    repository: TestBed.inject(ReleaseReviewRepository),
    http: TestBed.inject(HttpTestingController),
  }
}

type FailingPost = { post: () => Observable<never> }

/** The adapter over an HTTP client whose every POST fails with `error`, not an HTTP response. */
export function setUpFailingReleaseReviewRepository(error: unknown): ReleaseReviewRepository {
  const failing: FailingPost = { post: () => throwError(() => error) }
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [
      { provide: HttpClient, useValue: failing },
      { provide: ReleaseReviewRepository, useClass: HttpReleaseReviewRepository },
    ],
  })
  return TestBed.inject(ReleaseReviewRepository)
}
