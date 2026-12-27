import type { AlbumResponse } from '@entities/Album'
import { describe, expect, it } from 'vitest'
import { toPublicRelease } from './toPublicRelease'

const album: AlbumResponse = {
  artistId: 'artist-1',
  cover: 'cover.jpg',
  createdAt: '2026-01-01T00:00:00.000Z',
  description: 'Liner notes',
  id: 'album-1',
  releaseDate: '2026-03-04T00:00:00.000Z',
  title: 'Night Drive',
  tracks: [],
  type: 'EP',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

describe('toPublicRelease', () => {
  it('keeps only the fields the public pages show', () => {
    expect(toPublicRelease(album)).toEqual({
      cover: 'cover.jpg',
      description: 'Liner notes',
      id: 'album-1',
      releaseDate: '2026-03-04T00:00:00.000Z',
      title: 'Night Drive',
      type: 'EP',
    })
  })

  it('treats a release without a type as an album', () => {
    expect(toPublicRelease({ ...album, type: undefined }).type).toBe('ALBUM')
  })
})
