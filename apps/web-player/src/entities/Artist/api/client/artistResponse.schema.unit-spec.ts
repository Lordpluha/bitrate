import { describe, expect, it } from 'vitest'
import {
  artistResponseSchema,
  artistsResponseSchema,
} from './artistResponse.schema'

const artist = { id: 'ar1', username: 'user-ar1' }

describe('artistResponseSchema', () => {
  it('treats an artist without the flag as not verified', () => {
    expect(artistResponseSchema.parse(artist)).toMatchObject({
      verified: false,
    })
  })
})

describe('artistsResponseSchema', () => {
  it('reads a bare list of artists', () => {
    expect(artistsResponseSchema.parse([artist])).toEqual([
      artistResponseSchema.parse(artist),
    ])
  })

  it('unwraps a list sent as { data }', () => {
    expect(artistsResponseSchema.parse({ data: [artist] })).toEqual([
      artistResponseSchema.parse(artist),
    ])
  })

  it('rejects a body that is neither', () => {
    expect(() => artistsResponseSchema.parse({ items: [artist] })).toThrow()
  })
})
