import { TestBed } from '@angular/core/testing'
import { ActionNotAllowedError, type BatchResult, type Page } from '@domain/shared'
import {
  type ProcessingAttempt,
  type Track,
  type TrackAudioSource,
  type TrackDetail,
  TrackRepository,
} from '@domain/track'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReprocessTrackUseCase } from './reprocess-track.use-case'

const reprocess = vi.fn<(id: string) => Promise<void>>()

class StubTrackRepository extends TrackRepository {
  override list(): Promise<Page<Track>> {
    throw new Error('not used')
  }

  override getById(): Promise<TrackDetail> {
    throw new Error('not used')
  }

  override reprocess(id: string): Promise<void> {
    return reprocess(id)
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

function track(overrides: Partial<Track> = {}): Track {
  return {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    title: 'Night Drive',
    artistUsername: 'dj-test',
    coverUrl: null,
    processingStatus: 'FAILED',
    processingError: null,
    processingAttempts: 1,
    processingStartedAt: null,
    processingFinishedAt: null,
    updatedAt: new Date('2026-09-01T09:59:00.000Z'),
    takenDownAt: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    ...overrides,
  }
}

describe('ReprocessTrackUseCase', () => {
  let useCase: ReprocessTrackUseCase

  beforeEach(() => {
    reprocess.mockReset().mockResolvedValue(undefined)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: TrackRepository, useClass: StubTrackRepository }],
    })
    useCase = TestBed.inject(ReprocessTrackUseCase)
  })

  it('reprocesses a failed track by id', async () => {
    await expect(useCase.execute(track())).resolves.toBeUndefined()

    expect(reprocess).toHaveBeenCalledWith('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('waits for the repository and surfaces its failure', async () => {
    reprocess.mockRejectedValue(new Error('network'))

    await expect(useCase.execute(track())).rejects.toThrow('network')
  })

  it('refuses a finished track without calling the API', async () => {
    await expect(useCase.execute(track({ processingStatus: 'READY' }))).rejects.toThrow(
      ActionNotAllowedError,
    )
    expect(reprocess).not.toHaveBeenCalled()
  })
})
