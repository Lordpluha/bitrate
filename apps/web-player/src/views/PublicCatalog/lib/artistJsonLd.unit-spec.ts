import type { AlbumResponse } from '@entities/Album'
import { ROUTES } from '@shared/routes'
import { toAbsoluteUrl } from '@shared/seo'
import { getArtistAvatarUrl } from '@shared/utils/mediaUrl'
import { describe, expect, it } from 'vitest'
import type { PublicArtist } from '../model/publicArtist.types'
import { artistJsonLd } from './artistJsonLd'

const album = (id: string, title: string): AlbumResponse => ({
  artistId: 'artist-1',
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  description: null,
  id,
  releaseDate: null,
  title,
  updatedAt: '2026-01-01T00:00:00.000Z',
})

const artist: PublicArtist = {
  avatar: 'nova.jpg',
  bio: 'Synth duo',
  username: 'nova',
}

describe('artistJsonLd', () => {
  it('describes the artist and links each release', () => {
    expect(
      artistJsonLd({
        albums: [album('a1', 'First'), album('a2', 'Second')],
        artist,
      }),
    ).toEqual({
      '@type': 'MusicGroup',
      album: [
        {
          '@type': 'MusicAlbum',
          name: 'First',
          url: toAbsoluteUrl(ROUTES.publicAlbum('a1')),
        },
        {
          '@type': 'MusicAlbum',
          name: 'Second',
          url: toAbsoluteUrl(ROUTES.publicAlbum('a2')),
        },
      ],
      description: 'Synth duo',
      image: toAbsoluteUrl(getArtistAvatarUrl('nova.jpg')),
      name: 'nova',
      url: toAbsoluteUrl(ROUTES.publicArtist('nova')),
    })
  })

  it('leaves out the bio and image the artist has not set', () => {
    const node = artistJsonLd({
      albums: [],
      artist: { ...artist, avatar: null, bio: null },
    })
    expect(node.description).toBeUndefined()
    expect(node.image).toBeUndefined()
    expect(node.album).toEqual([])
  })
})
