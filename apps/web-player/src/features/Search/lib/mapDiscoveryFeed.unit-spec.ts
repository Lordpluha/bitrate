import { describe, expect, it } from 'vitest'

import type {
  DiscoveryFeedItem,
  DiscoveryPlaylist,
  DiscoveryTrack,
} from '@/entities/Discovery'
import {
  getAlbumCoverUrl,
  getPlaylistCoverUrl,
  getTrackCoverUrl,
} from '@/shared/utils/mediaUrl'

import {
  mapDiscoveryFeedItem,
  mapDiscoveryPlaylist,
  mapDiscoveryTrack,
} from './mapDiscoveryFeed'

const person = { avatar: null, id: 'person-1', username: 'mira sol' }

const bareItem: DiscoveryFeedItem = { cover: 'cover.jpg', id: 'x1', title: 'X' }

describe('mapDiscoveryFeedItem', () => {
  it('maps a new release to an album card by its artist', () => {
    expect(
      mapDiscoveryFeedItem('new-releases', { ...bareItem, artist: person }),
    ).toEqual({
      description: 'mira sol',
      href: '/main/album/x1',
      id: 'x1',
      image: getAlbumCoverUrl('cover.jpg'),
      playKind: 'album',
      title: 'X',
    })
  })

  it('labels a new release without an artist as an album', () => {
    expect(mapDiscoveryFeedItem('new-releases', bareItem).description).toBe(
      'Album',
    )
  })

  it('maps a popular playlist to a playlist card by its owner', () => {
    expect(
      mapDiscoveryFeedItem('popular-playlists', {
        ...bareItem,
        description: 'Late night',
        user: person,
      }),
    ).toEqual({
      description: 'mira sol',
      href: '/main/playlist/x1',
      id: 'x1',
      image: getPlaylistCoverUrl('cover.jpg'),
      playKind: 'playlist',
      title: 'X',
    })
  })

  it('describes an ownerless playlist by its text, then generically', () => {
    const described = { ...bareItem, description: 'Late night' }

    expect(
      mapDiscoveryFeedItem('popular-playlists', described).description,
    ).toBe('Late night')
    expect(
      mapDiscoveryFeedItem('popular-playlists', bareItem).description,
    ).toBe('Playlist')
  })

  it('maps any other section to a track card linking its artist', () => {
    expect(
      mapDiscoveryFeedItem('trending', { ...bareItem, artist: person }),
    ).toEqual({
      description: 'mira sol',
      href: '/main/artist/mira%20sol',
      id: 'x1',
      image: getTrackCoverUrl('cover.jpg'),
      playKind: 'track',
      title: 'X',
    })
  })

  it('links a track card by artist id, or nowhere, without an artist', () => {
    const byId = mapDiscoveryFeedItem('trending', {
      ...bareItem,
      artistId: 'artist-9',
    })

    expect(byId.description).toBe('Track')
    expect(byId.href).toBe('/main/artist/artist-9')
    expect(mapDiscoveryFeedItem('trending', bareItem).href).toBeUndefined()
  })
})

const playlist: DiscoveryPlaylist = {
  cover: null,
  description: null,
  id: 'pl-1',
  title: 'Mix',
  userId: 'user-1',
}

describe('mapDiscoveryPlaylist', () => {
  it('maps a playlist to a card by its owner', () => {
    expect(
      mapDiscoveryPlaylist({ ...playlist, description: 'Calm', user: person }),
    ).toEqual({
      description: 'mira sol',
      href: '/main/playlist/pl-1',
      id: 'pl-1',
      image: getPlaylistCoverUrl(null),
      playKind: 'playlist',
      title: 'Mix',
    })
  })

  it('describes an ownerless playlist by its text, then generically', () => {
    expect(
      mapDiscoveryPlaylist({ ...playlist, description: 'Calm' }).description,
    ).toBe('Calm')
    expect(mapDiscoveryPlaylist(playlist).description).toBe('Playlist')
  })
})

const track: DiscoveryTrack = {
  artistId: 'artist-9',
  cover: 'track.jpg',
  id: 'tr-1',
  title: 'Song',
}

describe('mapDiscoveryTrack', () => {
  it('maps a track to a card linking its artist page', () => {
    expect(mapDiscoveryTrack({ ...track, artist: person })).toEqual({
      description: 'mira sol',
      href: '/main/artist/mira%20sol',
      id: 'tr-1',
      image: getTrackCoverUrl('track.jpg'),
      playKind: 'track',
      title: 'Song',
    })
  })

  it('falls back to the artist id link and a generic label', () => {
    const card = mapDiscoveryTrack(track)

    expect(card.description).toBe('Track')
    expect(card.href).toBe('/main/artist/artist-9')
  })

  it('links nowhere when the track has no artist id', () => {
    expect(mapDiscoveryTrack({ ...track, artistId: '' }).href).toBeUndefined()
  })
})
