import { describe, expect, it } from 'vitest'
import { activitySchema, friendRequestSchema, friendSchema } from './social'

const user = { id: 'u2', username: 'mira', avatar: null, description: null }

describe('friendSchema', () => {
  const friend = {
    friendsSince: '2026-01-01T00:00:00.000Z',
    user,
    presence: {
      status: 'online',
      lastActiveAt: '2026-12-01T00:00:00.000Z',
      nowPlaying: {
        id: 't1',
        title: 'Neon',
        cover: 'covers/t1.jpg',
        artist: { id: 'a1', username: 'nova' },
      },
    },
  }

  it('keeps the presence and what the friend is playing', () => {
    expect(friendSchema.parse(friend)).toEqual(friend)
  })

  it('rejects an unknown presence status', () => {
    const invalid = { ...friend, presence: { ...friend.presence, status: 'busy' } }
    expect(friendSchema.safeParse(invalid).success).toBe(false)
  })

  it('rejects a playing track without its artist name', () => {
    const nowPlaying = { ...friend.presence.nowPlaying, artist: { id: 'a1' } }
    const invalid = { ...friend, presence: { ...friend.presence, nowPlaying } }
    expect(friendSchema.safeParse(invalid).success).toBe(false)
  })
})

describe('friendRequestSchema', () => {
  it('keeps the request id, date and sender', () => {
    const request = { id: 'r1', createdAt: '2026-12-01T00:00:00.000Z', user }
    expect(friendRequestSchema.parse(request)).toEqual(request)
  })

  it('rejects a request without an id', () => {
    expect(friendRequestSchema.safeParse({ createdAt: 'x', user }).success).toBe(false)
  })
})

describe('activitySchema', () => {
  it('keeps the listener, the track and when it played', () => {
    const activity = {
      user,
      track: { id: 't1', title: 'Neon', cover: null, artistId: 'a1' },
      listenedAt: '2026-12-01T00:00:00.000Z',
    }
    expect(activitySchema.parse(activity)).toEqual(activity)
  })

  it('rejects an activity without a track', () => {
    expect(activitySchema.safeParse({ user, listenedAt: 'x' }).success).toBe(false)
  })
})
