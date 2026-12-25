import type { AlbumResponse } from '@entities/Album'
import { ROUTES } from '@shared/routes'
import { toAbsoluteUrl } from '@shared/seo'
import { getAlbumCoverUrl } from '@shared/utils/mediaUrl'
import { describe, expect, it } from 'vitest'
import { albumJsonLd } from './albumJsonLd'

type AlbumTrack = NonNullable<AlbumResponse['tracks']>[number]

const albumTrack = (
  title: string,
  duration: AlbumTrack['duration'],
): AlbumTrack => ({
  artistId: 'artist-1',
  cover: 'track.jpg',
  createdAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  discNumber: 1,
  duration,
  durationTicks: null,
  explicit: false,
  fragmentTimescale: null,
  id: `track-${title}`,
  isrc: null,
  language: null,
  lyrics: null,
  playCount: 0,
  popularity: 0,
  previewUrl: null,
  processingAttempts: 0,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  publishedAt: null,
  releaseDate: null,
  title,
  trackNumber: 1,
  updatedAt: '2026-01-01T00:00:00.000Z',
})

const album: AlbumResponse = {
  artistId: 'artist-1',
  cover: 'cover.jpg',
  createdAt: '2026-01-01T00:00:00.000Z',
  description: null,
  id: 'album-1',
  releaseDate: '2026-03-04T12:30:00.000Z',
  title: 'Night Drive',
  tracks: [albumTrack('Intro', 61.6), albumTrack('Outro', null)],
  type: 'EP',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

describe('albumJsonLd', () => {
  it('describes the album, its artist and its tracks', () => {
    expect(albumJsonLd({ album, artistName: 'nova' })).toEqual({
      '@type': 'MusicAlbum',
      albumReleaseType: 'https://schema.org/EPRelease',
      byArtist: {
        '@type': 'MusicGroup',
        name: 'nova',
        url: toAbsoluteUrl(ROUTES.publicArtist('nova')),
      },
      datePublished: '2026-03-04',
      image: toAbsoluteUrl(getAlbumCoverUrl('cover.jpg')),
      name: 'Night Drive',
      numTracks: 2,
      track: [
        { '@type': 'MusicRecording', duration: 'PT62S', name: 'Intro' },
        { '@type': 'MusicRecording', duration: undefined, name: 'Outro' },
      ],
      url: toAbsoluteUrl(ROUTES.publicAlbum('album-1')),
    })
  })

  it('treats a release without a type as an album release', () => {
    const node = albumJsonLd({
      album: { ...album, type: undefined },
      artistName: 'nova',
    })
    expect(node.albumReleaseType).toBe('https://schema.org/AlbumRelease')
  })

  it('leaves out the artist when the account is gone', () => {
    expect(albumJsonLd({ album, artistName: null }).byArtist).toBeUndefined()
  })

  it('leaves out the date and tracks the album does not have', () => {
    const node = albumJsonLd({
      album: { ...album, releaseDate: null, tracks: undefined },
      artistName: 'nova',
    })
    expect(node.datePublished).toBeUndefined()
    expect(node.numTracks).toBeUndefined()
    expect(node.track).toBeUndefined()
  })
})
