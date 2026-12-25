import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Track, TrackRepository } from '@domain/track'
import { ActionNotAllowedError } from '@domain/shared'
import { StubTrackRepository, track } from '@testing/track'
import { TakeDownTrackUseCase } from './take-down-track.use-case'

/** A live track with no processing attempts on record. */
const unattemptedTrack = (overrides: Partial<Track> = {}) =>
  track({ processingAttempts: 0, ...overrides })

let tracks: StubTrackRepository

function create(): TakeDownTrackUseCase {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [{ provide: TrackRepository, useValue: tracks }],
  })

  return TestBed.inject(TakeDownTrackUseCase)
}

describe('TakeDownTrackUseCase', () => {
  beforeEach(() => {
    tracks = new StubTrackRepository()
    tracks.takeDownMock.mockResolvedValue(undefined)
  })

  it('takes down a track that is not taken down', async () => {
    await create().execute({ track: unattemptedTrack(), reason: 'rights claim' })

    expect(tracks.takeDownMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      reason: 'rights claim',
    })
  })

  it('refuses a track that is already taken down, without calling the API', async () => {
    const already = unattemptedTrack({ takenDownAt: new Date('2026-09-10T08:00:00.000Z') })

    await expect(create().execute({ track: already })).rejects.toThrow(ActionNotAllowedError)
    expect(tracks.takeDownMock).not.toHaveBeenCalled()
  })
})
