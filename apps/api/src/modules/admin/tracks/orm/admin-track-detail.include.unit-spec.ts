import { describe, expect, it } from '@jest/globals'
import { DETAIL_INCLUDE } from './admin-track-detail.include'

describe('DETAIL_INCLUDE', () => {
  it('hydrates exactly the relations the admin track detail shows', () => {
    expect(DETAIL_INCLUDE).toEqual({
      artist: { select: { username: true } },
      audioFiles: { select: { id: true, format: true, bitrate: true, codec: true, size: true } },
      artists: { include: { artist: { select: { username: true } } } },
      genres: { include: { genre: { select: { id: true, name: true, slug: true } } } },
      albums: { include: { album: { select: { id: true, title: true } } } },
    })
  })
})
