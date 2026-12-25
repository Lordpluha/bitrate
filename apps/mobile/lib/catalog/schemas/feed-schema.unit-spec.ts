import { feedSchema } from './feed-schema'

const person = { id: 'a1', username: 'nova', avatar: null }

const item = {
  id: 'x1',
  title: 'Night Drive',
  cover: 'night.jpg',
  description: null,
  artistId: 'a1',
  artist: person,
  userId: 'u1',
  user: { id: 'u1', username: 'curator', avatar: 'me.png' },
  duration: 200,
}

const feedWith = (items: object[]) => ({ sections: [{ id: 'made-for-you', title: 'Made for you', items }] })

describe('feedSchema', () => {
  it('keeps every section, item and person field of a valid feed', () => {
    const feed = feedWith([item, { id: 'x2', title: 'Bare', cover: null }])
    expect(feedSchema.parse(feed)).toEqual(feed)
  })

  it('rejects a response without sections', () => {
    expect(feedSchema.safeParse({}).success).toBe(false)
  })

  it('rejects a section without an id or a title', () => {
    expect(feedSchema.safeParse({ sections: [{ title: 'Made for you', items: [] }] }).success).toBe(false)
    expect(feedSchema.safeParse({ sections: [{ id: 'made-for-you', items: [] }] }).success).toBe(false)
  })

  it('rejects an item with a missing title or a numeric cover', () => {
    expect(feedSchema.safeParse(feedWith([{ id: 'x1', cover: null }])).success).toBe(false)
    expect(feedSchema.safeParse(feedWith([{ id: 'x1', title: 'Night Drive', cover: 1 }])).success).toBe(false)
  })

  it('rejects an item whose artist has no username', () => {
    const broken = { ...item, artist: { id: 'a1', avatar: null } }
    expect(feedSchema.safeParse(feedWith([broken])).success).toBe(false)
  })
})
