import { describe, expect, it } from 'vitest'
import { playlistDetailSchema, playlistSchema } from './playlist'

const playlist = {
  id: 'p1',
  title: 'Night drive',
  cover: 'covers/p1.jpg',
  description: 'Late roads',
  isPublic: true,
  followersCount: 4,
  userId: 'u1',
  updatedAt: '2026-12-01T00:00:00.000Z',
  user: { id: 'u1', username: 'kit', avatar: null },
  _count: { tracks: 3 },
  tracks: [{ id: 't1', cover: 'covers/t1.jpg' }],
}

describe('playlistSchema', () => {
  it('keeps the owner, the track count and the preview covers', () => {
    expect(playlistSchema.parse(playlist)).toEqual(playlist)
  })

  it('rejects a playlist without an owner id', () => {
    const { userId: _userId, ...rest } = playlist
    expect(playlistSchema.safeParse(rest).success).toBe(false)
  })

  it('rejects an owner without a username', () => {
    expect(playlistSchema.safeParse({ ...playlist, user: { id: 'u1' } }).success).toBe(false)
  })
})

describe('playlistDetailSchema', () => {
  const track = {
    id: 't1',
    title: 'Neon',
    cover: null,
    artistId: 'a1',
    playlistTrackId: 'pt1',
  }

  it('keeps full tracks with their playlist entry id', () => {
    const detail = { ...playlist, tracks: [track] }
    expect(playlistDetailSchema.parse(detail)).toEqual(detail)
  })

  it('requires the track list', () => {
    const { tracks: _tracks, ...rest } = playlist
    expect(playlistDetailSchema.safeParse(rest).success).toBe(false)
  })
})
