import { TestBed } from '@angular/core/testing'
import type { BatchResult, Page } from '@domain/shared'
import {
  type ProbeTrackAudioInput,
  type ProcessingAttempt,
  type Track,
  type TrackAudioSource,
  type TrackDetail,
  TrackRepository,
} from '@domain/track'
import { describe, expect, it, vi } from 'vitest'
import { PrepareTrackAudioUseCase } from './prepare-track-audio.use-case'

const probeAudio = vi.fn<(input: ProbeTrackAudioInput) => Promise<TrackAudioSource>>()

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

  override listProcessingAttempts(): Promise<Page<ProcessingAttempt>> {
    throw new Error('not used')
  }

  override probeAudio(input: ProbeTrackAudioInput): Promise<TrackAudioSource> {
    return probeAudio(input)
  }
}

describe('PrepareTrackAudioUseCase', () => {
  it('probes the requested rendition and returns the playable source', async () => {
    const source: TrackAudioSource = { url: 'https://cdn.test/a.mp4', bitrate: 256 }
    probeAudio.mockReset().mockResolvedValue(source)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: TrackRepository, useClass: StubTrackRepository }],
    })

    const result = await TestBed.inject(PrepareTrackAudioUseCase).execute({
      id: 'track-1',
      bitrate: 256,
    })

    expect(result).toBe(source)
    expect(probeAudio).toHaveBeenCalledWith({ id: 'track-1', bitrate: 256 })
  })
})
