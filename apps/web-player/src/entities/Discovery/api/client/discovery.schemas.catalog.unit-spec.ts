import { describe, expect, it } from 'vitest'

import {
  browseCategoriesSchema,
  categoryPlaylistsSchema,
  chartsSchema,
  topTracksSchema,
} from './discovery.schemas'
import { pageOf, playlistRow, trackRow } from './discovery.schemas.fixtures'

const category = {
  _count: { albums: 1, artists: 2, tracks: 3 },
  color: '#fff',
  cover: null,
  description: 'Loud',
  id: 'c1',
  name: 'Rock',
  slug: 'rock',
}

describe('browseCategoriesSchema', () => {
  it('keeps the page and every category field', () => {
    const body = pageOf([category])

    expect(browseCategoriesSchema.parse(body)).toEqual(body)
  })

  it('rejects a page without its total', () => {
    const { total: _total, ...body } = pageOf([category])

    expect(browseCategoriesSchema.safeParse(body).success).toBe(false)
  })
})

describe('categoryPlaylistsSchema', () => {
  it('keeps the page and every playlist field, owner included', () => {
    const body = pageOf([playlistRow])

    expect(categoryPlaylistsSchema.parse(body)).toEqual(body)
  })
})

describe('chartsSchema', () => {
  it('keeps the page and every track field, artist included', () => {
    const body = pageOf([trackRow])

    expect(chartsSchema.parse(body)).toEqual(body)
  })
})

describe('topTracksSchema', () => {
  it('keeps the play count of each track', () => {
    const body = pageOf([{ ...trackRow, plays: 12 }])

    expect(topTracksSchema.parse(body)).toEqual(body)
  })

  it('rejects a track without a play count', () => {
    expect(topTracksSchema.safeParse(pageOf([trackRow])).success).toBe(false)
  })
})
