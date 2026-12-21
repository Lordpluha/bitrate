import { mapFeedItem } from './map-feed-item'

const item = {
  id: 'x1',
  title: 'Night Drive',
  cover: null,
  artistId: 'a1',
  artist: { id: 'a1', username: 'nova', avatar: null },
  user: { id: 'u1', username: 'curator', avatar: null },
}

const bare = { id: 'x2', title: 'Untitled', cover: null }

describe('mapFeedItem', () => {
  it('treats new releases as albums', () => {
    expect(mapFeedItem('new-releases', item)).toMatchObject({ kind: 'album', subtitle: 'nova' })
  })

  it('leaves an album without an artist unsubtitled', () => {
    expect(mapFeedItem('new-releases', bare)).toMatchObject({ kind: 'album', subtitle: null })
  })

  it('treats popular playlists as playlists owned by a user', () => {
    expect(mapFeedItem('popular-playlists', item)).toMatchObject({ kind: 'playlist', subtitle: 'curator' })
  })

  it('subtitles an ownerless playlist with its description, or nothing', () => {
    expect(mapFeedItem('popular-playlists', { ...bare, description: 'Late hours' })).toMatchObject({
      kind: 'playlist',
      subtitle: 'Late hours',
    })
    expect(mapFeedItem('popular-playlists', bare)).toMatchObject({ kind: 'playlist', subtitle: null })
  })

  it('treats every other section as playable tracks', () => {
    const card = mapFeedItem('made-for-you', item)
    expect(card.kind).toBe('track')
    if (card.kind !== 'track') return
    expect(card.track).toEqual({
      id: 'x1',
      title: 'Night Drive',
      artistName: 'nova',
      artistId: 'a1',
      coverUrl: null,
      durationSec: null,
    })
  })

  it('takes the artist id from the nested artist when the item has none', () => {
    const card = mapFeedItem('made-for-you', { ...item, artistId: undefined, artist: { ...item.artist, id: 'a9' } })
    expect(card).toMatchObject({ kind: 'track', track: { artistId: 'a9' } })
  })

  it('maps an artistless track without artist details', () => {
    const card = mapFeedItem('made-for-you', bare)
    expect(card).toMatchObject({ kind: 'track', subtitle: null, track: { artistName: null, artistId: null } })
  })
})
