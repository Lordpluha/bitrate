import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { ReleaseReviewRepository, type ReleaseSubmission } from '@domain/release-review'
import type { Page } from '@domain/shared'
import { releaseSubmission as submission, StubReleaseRepository } from '@testing/release-review'
import { GetReleaseQueueStatsUseCase } from './get-release-queue-stats.use-case'

function page(total: number, items: ReleaseSubmission[] = []): Page<ReleaseSubmission> {
  return { items, total, page: 1, limit: 1 }
}

let releases: StubReleaseRepository

function create(): GetReleaseQueueStatsUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: ReleaseReviewRepository, useValue: releases }],
  })
  return TestBed.inject(GetReleaseQueueStatsUseCase)
}

describe('GetReleaseQueueStatsUseCase', () => {
  beforeEach(() => {
    releases = new StubReleaseRepository()
  })

  it('counts what awaits review and what waits on artists, dating the oldest submission', async () => {
    releases.listMock.mockImplementation(({ filter }) =>
      Promise.resolve(filter.status === 'SUBMITTED' ? page(7, [submission()]) : page(3)),
    )

    expect(await create().execute()).toEqual({
      awaiting: 7,
      changesRequested: 3,
      oldestAwaitingAt: new Date('2026-10-20T09:00:00.000Z'),
    })
  })

  it('asks the queue for one row of each status', async () => {
    releases.listMock.mockResolvedValue(page(0))

    await create().execute()

    expect(releases.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { status: 'SUBMITTED' },
    })
    expect(releases.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { status: 'REJECTED' },
    })
  })

  it('has no oldest date when nothing awaits review, or the row was never submitted', async () => {
    releases.listMock.mockResolvedValue(page(0))
    expect((await create().execute()).oldestAwaitingAt).toBeNull()

    releases.listMock.mockResolvedValue(page(1, [submission({ submittedAt: null })]))
    expect((await create().execute()).oldestAwaitingAt).toBeNull()
  })

  it('fails when either count fails', async () => {
    releases.listMock.mockImplementation(({ filter }) =>
      filter.status === 'REJECTED' ? Promise.reject(new Error('down')) : Promise.resolve(page(1)),
    )

    await expect(create().execute()).rejects.toThrow('down')
  })
})
