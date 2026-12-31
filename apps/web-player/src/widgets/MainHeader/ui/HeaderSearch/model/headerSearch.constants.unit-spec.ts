import { describe, expect, it } from 'vitest'
import { headerSearchTypes } from './headerSearch.constants'

describe('headerSearchTypes', () => {
  it('asks search for the kinds the dropdown can show', () => {
    expect(headerSearchTypes).toEqual(['tracks', 'albums', 'playlists'])
  })
})
