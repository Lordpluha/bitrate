import { describe, expect, it } from 'vitest'
import { albumSchema, artistSchema, trackSchema } from './catalog'

const track = { id: 't1', title: 'Song', cover: null, artistId: 'a1', duration: 180, plays: 3 }

describe('trackSchema', () => {
  it('keeps the fields the desktop reads', () => {
    const artist = { id: 'a1', username: 'band', avatar: null }
    expect(trackSchema.parse({ ...track, artist, unknown: 1 })).toEqual({ ...track, artist })
  })

  it('rejects a track without an id or title', () => {
    expect(trackSchema.safeParse({ ...track, id: undefined }).success).toBe(false)
    expect(trackSchema.safeParse({ ...track, title: 7 }).success).toBe(false)
  })
})

describe('albumSchema', () => {
  const album = { id: 'al1', title: 'Record', cover: 'covers/1', artistId: 'a1', type: 'EP' }

  it('keeps the album with its tracks', () => {
    expect(albumSchema.parse({ ...album, tracks: [track] })).toEqual({ ...album, tracks: [track] })
  })

  it('rejects an unknown album type and invalid tracks', () => {
    expect(albumSchema.safeParse({ ...album, type: 'MIXTAPE' }).success).toBe(false)
    expect(albumSchema.safeParse({ ...album, tracks: [{ id: 't1' }] }).success).toBe(false)
  })
})

describe('artistSchema', () => {
  const artist = { id: 'a1', username: 'band', avatar: null, verified: true, listeners: 12 }

  it('keeps the profile fields', () => {
    expect(artistSchema.parse({ ...artist, extra: 'x' })).toEqual(artist)
  })

  it('rejects an artist without a username', () => {
    expect(artistSchema.safeParse({ id: 'a1' }).success).toBe(false)
  })
})
