import { TestBed } from '@angular/core/testing'
import type { BatchResult, Page } from '@domain/shared'
import {
  type ProcessingAttempt,
  type Track,
  type TrackAudioSource,
  type TrackDetail,
  TrackRepository,
} from '@domain/track'
import { describe, expect, it, vi } from 'vitest'
import { ListProcessingAttemptsUseCase } from './list-processing-attempts.use-case'

const listProcessingAttempts =
  vi.fn<(trackId: string, page: number) => Promise<Page<ProcessingAttempt>>>()

class StubTrackRepository extends TrackRepository {
  override list(): Promise<Page<Track>> {
    throw new Error('not used')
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

  override listProcessingAttempts(trackId: string, page: number): Promise<Page<ProcessingAttempt>> {
    return listProcessingAttempts(trackId, page)
  }

  override probeAudio(): Promise<TrackAudioSource> {
    throw new Error('not used')
  }
}

describe('ListProcessingAttemptsUseCase', () => {
  it('fetches the requested page of one track and returns it', async () => {
    const page: Page<ProcessingAttempt> = { items: [], total: 0, page: 3, limit: 20 }
    listProcessingAttempts.mockReset().mockResolvedValue(page)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: TrackRepository, useClass: StubTrackRepository }],
    })

    const result = await TestBed.inject(ListProcessingAttemptsUseCase).execute({
      trackId: 'track-1',
      page: 3,
    })

    expect(result).toBe(page)
    expect(listProcessingAttempts).toHaveBeenCalledWith('track-1', 3)
  })
})
