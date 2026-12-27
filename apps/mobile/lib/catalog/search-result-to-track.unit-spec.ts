import type { SearchResult } from './search-query'
import { searchResultToTrack } from './search-result-to-track'

const hit: SearchResult = {
  id: 't1',
  title: 'Night Drive',
  subtitle: 'nova',
  image: 'night.jpg',
  type: 'tracks',
  rank: 1,
  artistId: 'a1',
  ownerId: null,
}

describe('searchResultToTrack', () => {
  it('uses the subtitle as the artist name and resolves the cover', () => {
    expect(searchResultToTrack(hit)).toEqual({
      id: 't1',
      title: 'Night Drive',
      artistName: 'nova',
      artistId: 'a1',
      coverUrl: 'https://api.test/static/tracks/covers/night.jpg',
      durationSec: null,
    })
  })
})
