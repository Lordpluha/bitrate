import { describe, expect, it } from 'vitest'
import type { SearchResult, SearchType } from '@/shared/api/schemas/search'
import { hitCover } from './hitCover'

const hit = (image: string | null): SearchResult => ({
  id: 'h1',
  title: 'Night Drive',
  image,
  type: 'track',
})

describe('hitCover', () => {
  it.each<[SearchType, string]>([
    ['tracks', '/api-media/static/tracks/covers/c.webp'],
    ['albums', '/api-media/static/albums/covers/c.webp'],
    ['artists', '/api-media/static/artists/avatars/c.webp'],
    ['playlists', '/api-media/static/playlists/covers/c.webp'],
  ])('reads a %s image from its own folder', (type, url) => {
    expect(hitCover(hit('c.webp'), type)).toBe(url)
  })

  it('is null for a hit without an image', () => {
    expect(hitCover(hit(null), 'albums')).toBeNull()
  })
})
