import { describe, expect, it } from 'vitest'
import { searchTypes } from './search.constants'

describe('searchTypes', () => {
  it('asks the search API for every result kind the page renders', () => {
    expect([...searchTypes].sort()).toEqual([
      'albums',
      'artists',
      'playlists',
      'tracks',
    ])
  })
})
