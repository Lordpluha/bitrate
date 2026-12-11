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
import { GetTrackUseCase } from './get-track.use-case'

const getById = vi.fn<(id: string) => Promise<TrackDetail>>()

class StubTrackRepository extends TrackRepository {
  override list(): Promise<Page<Track>> {
    throw new Error('not used')
  }

  override getById(id: string): Promise<TrackDetail> {
    return getById(id)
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

function detail(): TrackDetail {
  return {
    id: '9f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Night Drive',
    artistId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
    artistUsername: 'dj-test',
    coverUrl: null,
    processingStatus: 'READY',
    processingError: null,
    processingAttempts: 1,
    processingStartedAt: null,
    processingFinishedAt: new Date('2026-09-01T10:02:00.000Z'),
    updatedAt: new Date('2026-09-01T10:02:00.000Z'),
    takenDownAt: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    audioFiles: [],
    artists: [],
    genres: [],
    albums: [],
    openReportCount: 0,
  }
}

describe('GetTrackUseCase', () => {
  it('fetches one track by id and returns its detail', async () => {
    const track = detail()
    getById.mockReset().mockResolvedValue(track)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: TrackRepository, useClass: StubTrackRepository }],
    })

    const result = await TestBed.inject(GetTrackUseCase).execute(track.id)

    expect(result).toBe(track)
    expect(getById).toHaveBeenCalledWith('9f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })
})
