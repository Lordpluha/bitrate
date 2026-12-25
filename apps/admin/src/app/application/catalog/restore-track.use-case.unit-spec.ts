import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Track, TrackRepository } from '@domain/track'
import { ActionNotAllowedError } from '@domain/shared'
import { StubTrackRepository, track } from '@testing/track'
import { RestoreTrackUseCase } from './restore-track.use-case'

/** A track a moderator took down before it was ever processed. */
const takenDownTrack = (overrides: Partial<Track> = {}) =>
  track({
    processingAttempts: 0,
    takenDownAt: new Date('2026-09-10T08:00:00.000Z'),
    ...overrides,
  })

let tracks: StubTrackRepository

function create(): RestoreTrackUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: TrackRepository, useValue: tracks }],
  })

  return TestBed.inject(RestoreTrackUseCase)
}

describe('RestoreTrackUseCase', () => {
  beforeEach(() => {
    tracks = new StubTrackRepository()
    tracks.restoreMock.mockResolvedValue(undefined)
  })

  it('restores a taken-down track', async () => {
    await create().execute({ track: takenDownTrack(), reason: 'appeal upheld' })

    expect(tracks.restoreMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      reason: 'appeal upheld',
    })
  })

  it('refuses a track that is not taken down, without calling the API', async () => {
    const active = takenDownTrack({ takenDownAt: null })

    await expect(create().execute({ track: active })).rejects.toThrow(ActionNotAllowedError)
    expect(tracks.restoreMock).not.toHaveBeenCalled()
  })
})
