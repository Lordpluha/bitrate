import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Track, TrackRepository } from '@domain/track'
import { StubTrackRepository, track } from '@testing/track'
import { GetCatalogStatsUseCase } from './get-catalog-stats.use-case'

/** A fresh upload still in the transcoder — the oldest one dates the processing backlog. */
const processingTrack = (overrides: Partial<Track> = {}) =>
  track({
    title: 'Late Signal',
    artistUsername: 'outer.loop',
    processingStatus: 'PROCESSING',
    processingStartedAt: new Date('2026-10-22T11:18:00.000Z'),
    updatedAt: new Date('2026-10-22T11:18:00.000Z'),
    createdAt: new Date('2026-10-22T11:17:00.000Z'),
    ...overrides,
  })

const TOTALS = { READY: 1284, PROCESSING: 47, FAILED: 3 }

let tracks: StubTrackRepository

function create(): GetCatalogStatsUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: TrackRepository, useValue: tracks }],
  })
  return TestBed.inject(GetCatalogStatsUseCase)
}

describe('GetCatalogStatsUseCase', () => {
  beforeEach(() => {
    tracks = new StubTrackRepository()
  })

  it('counts live tracks by where they are in the pipeline', async () => {
    tracks.listMock.mockImplementation(({ filter }) =>
      Promise.resolve({
        items: filter.processingStatus === 'PROCESSING' ? [processingTrack()] : [],
        total: filter.processingStatus ? TOTALS[filter.processingStatus] : 0,
        page: 1,
        limit: 1,
      }),
    )

    expect(await create().execute()).toEqual({
      ready: 1284,
      processing: 47,
      failed: 3,
      oldestProcessingAt: new Date('2026-10-22T11:18:00.000Z'),
    })
  })

  it('counts only live tracks, and dates the oldest one still processing', async () => {
    tracks.listMock.mockResolvedValue({ items: [], total: 0, page: 1, limit: 1 })

    await create().execute()

    expect(tracks.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: {
        processingStatus: 'PROCESSING',
        status: 'active',
        sort: { field: 'createdAt', direction: 'asc' },
      },
    })
    expect(tracks.listMock).toHaveBeenCalledWith({
      page: 1,
      limit: 1,
      filter: { processingStatus: 'FAILED', status: 'active' },
    })
  })

  it('falls back to the upload time when processing never started', async () => {
    tracks.listMock.mockResolvedValue({
      items: [processingTrack({ processingStartedAt: null })],
      total: 1,
      page: 1,
      limit: 1,
    })

    expect((await create().execute()).oldestProcessingAt).toEqual(
      new Date('2026-10-22T11:17:00.000Z'),
    )
  })

  it('fails when any count fails', async () => {
    tracks.listMock.mockImplementation(({ filter }) =>
      filter.processingStatus === 'FAILED'
        ? Promise.reject(new Error('down'))
        : Promise.resolve({ items: [], total: 1, page: 1, limit: 1 }),
    )

    await expect(create().execute()).rejects.toThrow('down')
  })
})
