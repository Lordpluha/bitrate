import { TestBed } from '@angular/core/testing'
import { ActionNotAllowedError, type BatchResult } from '@domain/shared'
import { TrackRepository } from '@domain/track'
import { StubTrackRepository, track } from '@testing/track'
import { beforeEach, describe, expect, it } from 'vitest'
import { TakeDownTracksBatchUseCase } from './take-down-tracks-batch.use-case'

const RESULT: BatchResult = { items: [], succeeded: 0, failed: 0 }

describe('TakeDownTracksBatchUseCase', () => {
  let tracks: StubTrackRepository
  let useCase: TakeDownTracksBatchUseCase

  beforeEach(() => {
    tracks = new StubTrackRepository()
    tracks.takeDownManyMock.mockResolvedValue(RESULT)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: TrackRepository, useValue: tracks }],
    })
    useCase = TestBed.inject(TakeDownTracksBatchUseCase)
  })

  it('sends every selected id in one request and returns the per-row result', async () => {
    const result = await useCase.execute([track({ id: 'a' }), track({ id: 'b' })])

    expect(tracks.takeDownManyMock).toHaveBeenCalledWith(['a', 'b'])
    expect(result).toBe(RESULT)
  })

  it('refuses a selection that includes an already taken-down track', () => {
    const gone = track({ takenDownAt: new Date('2026-09-02T00:00:00.000Z') })

    expect(() => useCase.execute([track({ id: 'a' }), gone])).toThrow(ActionNotAllowedError)
    expect(tracks.takeDownManyMock).not.toHaveBeenCalled()
  })

  it('refuses an empty selection and more than 100 rows', () => {
    expect(() => useCase.execute([])).toThrow(ActionNotAllowedError)
    const many = Array.from({ length: 101 }, (_, i) => track({ id: `t${i}` }))
    expect(() => useCase.execute(many)).toThrow(ActionNotAllowedError)
    expect(tracks.takeDownManyMock).not.toHaveBeenCalled()
  })

  it('accepts exactly 100 rows', async () => {
    const many = Array.from({ length: 100 }, (_, i) => track({ id: `t${i}` }))

    await expect(useCase.execute(many)).resolves.toBe(RESULT)
    expect(tracks.takeDownManyMock).toHaveBeenCalledWith(many.map((row) => row.id))
  })
})
