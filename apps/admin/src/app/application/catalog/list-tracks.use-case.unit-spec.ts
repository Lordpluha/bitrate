import { TestBed } from '@angular/core/testing'
import { type BatchResult, DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import {
  type ListTracksQuery,
  type ProcessingAttempt,
  type Track,
  type TrackAudioSource,
  type TrackDetail,
  TrackRepository,
} from '@domain/track'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ListTracksUseCase } from './list-tracks.use-case'

const list = vi.fn<(query: ListTracksQuery) => Promise<Page<Track>>>()

class StubTrackRepository extends TrackRepository {
  override list(query: ListTracksQuery): Promise<Page<Track>> {
    return list(query)
  }

  override getById(): Promise<TrackDetail> {
    throw new Error('not used')
  }

  override reprocess(): Promise<void> {
    throw new Error('not used')
  }

  override takeDown(): Promise<void> {
    throw new Error('not used')
  }

  override takeDownMany(): Promise<BatchResult> {
    throw new Error('not used')
  }

  override restore(): Promise<void> {
    throw new Error('not used')
  }

  override listProcessingAttempts(): Promise<Page<ProcessingAttempt>> {
    throw new Error('not used')
  }

  override probeAudio(): Promise<TrackAudioSource> {
    throw new Error('not used')
  }
}

const PAGE: Page<Track> = { items: [], total: 0, page: 2, limit: DEFAULT_PAGE_SIZE }

describe('ListTracksUseCase', () => {
  let useCase: ListTracksUseCase

  beforeEach(() => {
    list.mockReset().mockResolvedValue(PAGE)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: TrackRepository, useClass: StubTrackRepository }],
    })
    useCase = TestBed.inject(ListTracksUseCase)
  })

  it('requests the page with the default page size and the given filter', async () => {
    const result = await useCase.execute({ page: 2, filter: { processingStatus: 'FAILED' } })

    expect(result).toBe(PAGE)
    expect(list).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      filter: { processingStatus: 'FAILED' },
    })
  })

  it('sends an empty filter when none is given', async () => {
    await useCase.execute({ page: 1 })

    expect(list).toHaveBeenCalledWith({ page: 1, limit: 20, filter: {} })
  })
})
