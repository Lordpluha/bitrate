import { describe, expect, it } from 'vitest'
import type { SearchResult } from '@/shared/api/schemas/search'
import { collectionHref, hitHref } from './hitHref'

const hit: SearchResult = { id: 'id 1', title: 'nova wave', image: null, type: 'x' }

describe('collectionHref', () => {
  it('links an album by id', () => {
    expect(collectionHref(hit, 'albums')).toBe('/main/album/id%201')
  })

  it('links an artist by the username in its title', () => {
    expect(collectionHref(hit, 'artists')).toBe('/main/artist/nova%20wave')
  })

  it('links a playlist by id', () => {
    expect(collectionHref(hit, 'playlists')).toBe('/main/playlist/id%201')
  })
})

describe('hitHref', () => {
  it('has no page for a track', () => {
    expect(hitHref(hit, 'tracks')).toBeNull()
  })

  it('leads a collection hit to its page', () => {
    expect(hitHref(hit, 'albums')).toBe('/main/album/id%201')
    expect(hitHref(hit, 'artists')).toBe('/main/artist/nova%20wave')
  })
})
