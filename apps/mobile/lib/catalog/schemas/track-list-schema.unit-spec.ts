import { albumWithTracksSchema, trackListSchema } from './track-list-schema'

const track = {
  id: 't1',
  title: 'Night Drive',
  cover: 'night.jpg',
  duration: 200,
  artistId: 'a1',
  artist: { username: 'nova' },
}

describe('trackListSchema', () => {
  it('accepts a bare array and keeps the artist name', () => {
    expect(trackListSchema.parse([track])).toEqual([track])
  })

  it('unwraps a `{ data: [] }` envelope into the array', () => {
    expect(trackListSchema.parse({ data: [track] })).toEqual([track])
  })

  it('rejects a track without a title', () => {
    expect(trackListSchema.safeParse([{ id: 't1', cover: null }]).success).toBe(false)
  })

  it('rejects an envelope without data', () => {
    expect(trackListSchema.safeParse({ items: [track] }).success).toBe(false)
  })

  it('rejects an artist without a username', () => {
    expect(trackListSchema.safeParse([{ ...track, artist: {} }]).success).toBe(false)
  })
})

describe('albumWithTracksSchema', () => {
  it('keeps the album with its tracks', () => {
    const album = { id: 'al1', title: 'Neon', cover: null, tracks: [track] }
    expect(albumWithTracksSchema.parse(album)).toEqual(album)
  })

  it('rejects an album without an id or with a malformed track', () => {
    expect(albumWithTracksSchema.safeParse({ title: 'Neon', cover: null }).success).toBe(false)
    expect(albumWithTracksSchema.safeParse({ id: 'al1', title: 'Neon', cover: null, tracks: [{}] }).success).toBe(
      false,
    )
  })
})
