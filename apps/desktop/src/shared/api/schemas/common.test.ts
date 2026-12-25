import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { artistRefSchema, pageOf, publicUserSchema } from './common'

describe('pageOf', () => {
  const page = { data: ['a', 'b'], total: 12, page: 2, limit: 2 }

  it('keeps the items and the paging numbers', () => {
    expect(pageOf(z.string()).parse(page)).toEqual(page)
  })

  it('rejects items of the wrong shape', () => {
    expect(pageOf(z.string()).safeParse({ ...page, data: [1] }).success).toBe(false)
  })

  it('rejects a page without its total', () => {
    const { total: _total, ...rest } = page
    expect(pageOf(z.string()).safeParse(rest).success).toBe(false)
  })
})

describe('artistRefSchema', () => {
  it('keeps the id, name and avatar', () => {
    const artist = { id: 'a1', username: 'nova', avatar: '/static/nova.png' }
    expect(artistRefSchema.parse(artist)).toEqual(artist)
  })

  it('rejects an artist without an id', () => {
    expect(artistRefSchema.safeParse({ username: 'nova' }).success).toBe(false)
  })
})

describe('publicUserSchema', () => {
  it('keeps the id, name, avatar and description', () => {
    const user = { id: 'u1', username: 'kit', avatar: null, description: 'Listens a lot' }
    expect(publicUserSchema.parse(user)).toEqual(user)
  })

  it('rejects a user without a username', () => {
    expect(publicUserSchema.safeParse({ id: 'u1' }).success).toBe(false)
  })
})
