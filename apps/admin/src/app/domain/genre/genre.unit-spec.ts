import { describe, expect, it } from 'vitest'
import { countGenreReferences } from './genre'

describe('countGenreReferences', () => {
  it('adds up tracks, albums and artists', () => {
    expect(countGenreReferences({ tracks: 1, albums: 2, artists: 4 })).toBe(7)
  })

  it('is zero for an unreferenced genre', () => {
    expect(countGenreReferences({ tracks: 0, albums: 0, artists: 0 })).toBe(0)
  })
})
