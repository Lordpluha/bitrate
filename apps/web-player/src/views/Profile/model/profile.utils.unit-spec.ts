import { describe, expect, it } from 'vitest'
import type { ProfileTrack } from './profile.types'
import { getTrackArtistName } from './profile.utils'

const track = (artist?: ProfileTrack['artist']): ProfileTrack => ({
  artist,
  artistId: 'artist-1',
  cover: null,
  id: 'track-1',
  title: 'Track',
})

describe('getTrackArtistName', () => {
  it('shows the artist username when the track has one', () => {
    expect(getTrackArtistName(track({ username: 'nova' }))).toBe('nova')
  })

  it('falls back to the artist id when the username is missing', () => {
    expect(getTrackArtistName(track({ username: null }))).toBe('artist-1')
  })

  it('falls back to the artist id when the track has no artist', () => {
    expect(getTrackArtistName(track())).toBe('artist-1')
  })
})
