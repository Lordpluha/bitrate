import { describe, expect, it } from 'vitest'
import type { AlbumDetailDto } from './album.dto'
import { toAlbumDetail } from './album.mapper'

const dto: AlbumDetailDto = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Night Signal',
  cover: null,
  artistId: '9f2504e0-4f89-41d3-9a0c-0305e82c3302',
  artistUsername: 'dj-test',
  type: 'ALBUM',
  totalTracks: 0,
  releaseDate: null,
  deletedAt: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-02T00:00:00.000Z',
  tracks: [],
}

describe('toAlbumDetail', () => {
  it('carries the descriptive fields through when the API sends them', () => {
    const album = toAlbumDetail({
      ...dto,
      description: 'Late-night synth record',
      label: 'Neon Records',
      copyright: '2026 Neon Records',
    })

    expect(album.description).toBe('Late-night synth record')
    expect(album.label).toBe('Neon Records')
    expect(album.copyright).toBe('2026 Neon Records')
  })

  it('reads an absent descriptive field as null', () => {
    const album = toAlbumDetail(dto)

    expect(album.description).toBeNull()
    expect(album.label).toBeNull()
    expect(album.copyright).toBeNull()
  })
})
