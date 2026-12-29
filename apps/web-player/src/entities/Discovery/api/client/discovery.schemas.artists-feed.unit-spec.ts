import { describe, expect, it } from 'vitest'

import {
  artistChartsSchema,
  recommendationsFeedSchema,
  topArtistsSchema,
} from './discovery.schemas'
import { pageOf, person } from './discovery.schemas.fixtures'

const artist = {
  avatar: null,
  backgroundImage: 'bg.png',
  bio: 'Bio',
  id: 'ar1',
  username: 'neo',
}

describe('topArtistsSchema', () => {
  it('keeps the page and every artist field', () => {
    const body = pageOf([{ ...artist, plays: 99 }])

    expect(topArtistsSchema.parse(body)).toEqual(body)
  })
})

describe('artistChartsSchema', () => {
  it('keeps the page and every chart artist field', () => {
    const body = pageOf([{ ...artist, listeners: 5, verified: true }])

    expect(artistChartsSchema.parse(body)).toEqual(body)
  })
})

const feedItem = {
  artist: person,
  artistId: 'u1',
  cover: null,
  description: 'New',
  extra: 'kept',
  id: 'i1',
  title: 'Item',
  user: person,
  userId: 'u1',
}

describe('recommendationsFeedSchema', () => {
  it('keeps every section and item field, unknown item fields included', () => {
    const body = {
      sections: [{ id: 's1', items: [feedItem], title: 'For you' }],
    }

    expect(recommendationsFeedSchema.parse(body)).toEqual(body)
  })

  it('rejects an item without an id', () => {
    const { id: _id, ...item } = feedItem
    const body = { sections: [{ id: 's1', items: [item], title: 'For you' }] }

    expect(recommendationsFeedSchema.safeParse(body).success).toBe(false)
  })
})
