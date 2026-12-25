import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Overview, OverviewRepository } from '@domain/overview'
import { overview, StubOverviewRepository } from '@testing/overview'
import { GetOverviewUseCase } from './get-overview.use-case'

/** A dashboard with a little of everything waiting on staff. */
const busyOverview = (overrides: Partial<Overview> = {}) =>
  overview({
    reports: { open: 3, reviewing: 1 },
    tracks: { processing: 2, ready: 50, failed: 1, stuck: 1, stuckAfterMs: 1_800_000 },
    deactivated: { users: 2, artists: 0 },
    last7Days: { signups: 5, uploads: 12 },
    ...overrides,
  })

let overviews: StubOverviewRepository

function create(): GetOverviewUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: OverviewRepository, useValue: overviews }],
  })

  return TestBed.inject(GetOverviewUseCase)
}

describe('GetOverviewUseCase', () => {
  beforeEach(() => {
    overviews = new StubOverviewRepository()
  })

  it('returns the aggregate summary from the repository', async () => {
    const summary = busyOverview()
    overviews.getMock.mockResolvedValue(summary)

    const result = await create().execute()

    expect(result).toBe(summary)
  })

  it('propagates a repository rejection instead of swallowing it', async () => {
    overviews.getMock.mockRejectedValue(new Error('network down'))

    await expect(create().execute()).rejects.toThrow('network down')
  })
})
