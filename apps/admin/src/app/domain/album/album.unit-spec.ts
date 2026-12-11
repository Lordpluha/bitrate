import { describe, expect, it } from 'vitest'
import { album as sharedAlbum } from '@testing/album'
import { type Album, canRestoreAlbum, canTakeDownAlbum } from './album'

const album = (overrides: Partial<Album> = {}): Album =>
  sharedAlbum({
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
    ...overrides,
  })

describe('album policy', () => {
  it('allows taking down an active album and refuses one already taken down', () => {
    expect(canTakeDownAlbum(album()).allowed).toBe(true)
    expect(canTakeDownAlbum(album({ takenDownAt: new Date() }))).toEqual({
      allowed: false,
      reason: '"Night Signal" is already taken down.',
    })
  })

  it('allows restoring a taken-down album and refuses an active one', () => {
    expect(canRestoreAlbum(album({ takenDownAt: new Date() })).allowed).toBe(true)
    expect(canRestoreAlbum(album())).toEqual({
      allowed: false,
      reason: '"Night Signal" is not taken down.',
    })
  })
})
