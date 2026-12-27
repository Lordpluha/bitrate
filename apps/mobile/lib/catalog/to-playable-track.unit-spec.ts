import { toPlayableTrack } from './to-playable-track'

const full = {
  id: 't1',
  title: 'Night Drive',
  cover: 'night.jpg',
  duration: 200,
  artistId: 'a1',
  artist: { username: 'nova' },
}

describe('toPlayableTrack', () => {
  it('maps a full track with its own cover', () => {
    expect(toPlayableTrack({ track: full, fallbackCover: 'album.jpg' })).toEqual({
      id: 't1',
      title: 'Night Drive',
      artistName: 'nova',
      artistId: 'a1',
      coverUrl: 'https://api.test/static/tracks/covers/night.jpg',
      durationSec: 200,
    })
  })

  it('falls back to the album cover and nulls what the track lacks', () => {
    expect(toPlayableTrack({ track: { id: 't2', title: 'Bare', cover: null }, fallbackCover: 'album.jpg' })).toEqual({
      id: 't2',
      title: 'Bare',
      artistName: null,
      artistId: null,
      coverUrl: 'https://api.test/static/albums/covers/album.jpg',
      durationSec: null,
    })
  })

  it('tolerates a null artist and has no cover without a fallback', () => {
    const track = { id: 't3', title: 'Solo', cover: null, artist: null, artistId: null, duration: null }
    expect(toPlayableTrack({ track })).toMatchObject({ artistName: null, coverUrl: null })
  })
})
