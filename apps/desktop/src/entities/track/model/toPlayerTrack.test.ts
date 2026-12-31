import { describe, expect, it } from 'vitest'
import type { Track } from '@/shared/api/schemas/catalog'
import { toPlayerTrack } from './toPlayerTrack'

const base: Track = { id: 't1', title: 'Signal', cover: null, artistId: 'a1', duration: 200 }

describe('toPlayerTrack', () => {
  it('credits the embedded artist', () => {
    const track = toPlayerTrack({ ...base, artist: { id: 'a1', username: 'Nova', avatar: null } })
    expect(track.artists).toEqual([{ id: 'a1', name: 'Nova', username: 'Nova' }])
  })

  it('credits the artist looked up by id when none is embedded', () => {
    const artists = new Map([['a1', { id: 'a1', username: 'Nova', avatar: null }]])
    expect(toPlayerTrack(base, artists).artists[0]?.name).toBe('Nova')
  })

  it('credits the artist by id alone when no name is known', () => {
    expect(toPlayerTrack(base).artists).toEqual([{ id: 'a1', name: '', username: null }])
  })

  it('falls back to the album cover and a zero duration', () => {
    const track = toPlayerTrack({ ...base, duration: null }, new Map(), 'album.webp')
    expect(track.coverUrl).toBe('/api-media/static/albums/covers/album.webp')
    expect(track.duration).toBe(0)
  })
})
