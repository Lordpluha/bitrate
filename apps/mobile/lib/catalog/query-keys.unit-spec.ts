import { catalogKeys } from './query-keys'

describe('catalogKeys', () => {
  it('gives each list query its own static key', () => {
    expect(catalogKeys.feed).toEqual(['catalog', 'feed'])
    expect(catalogKeys.history).toEqual(['catalog', 'history'])
    expect(catalogKeys.myPlaylists).toEqual(['catalog', 'my-playlists'])
    expect(catalogKeys.likedTracks).toEqual(['catalog', 'liked-tracks'])
  })

  it('keys a search by its query and filter', () => {
    expect(catalogKeys.search('drive', 'albums')).toEqual(['catalog', 'search', 'drive', 'albums'])
    expect(catalogKeys.search('drive', 'all')).not.toEqual(catalogKeys.search('drive', 'albums'))
  })

  it('keys a collection by its kind and id', () => {
    expect(catalogKeys.collection('playlist', 'p1')).toEqual(['catalog', 'collection', 'playlist', 'p1'])
  })
})
