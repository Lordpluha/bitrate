import { describe, expect, it } from 'vitest'
import {
  friendRequestsSchema,
  friendsSchema,
  sendFriendRequestSchema,
} from './friends.schemas'

const user = { avatar: null, id: 'u1', username: 'mira' }
const nowPlaying = {
  artist: { id: 'a1', username: 'Luma Vale' },
  cover: 'cover.jpg',
  id: 't1',
  title: 'Afterglow',
}

describe('friendsSchema', () => {
  it('keeps the friend, their presence and what they play', () => {
    const [friend] = friendsSchema.parse([
      {
        friendsSince: '2026-01-02T00:00:00.000Z',
        presence: {
          lastActiveAt: '2026-03-04T00:00:00.000Z',
          nowPlaying,
          status: 'online',
        },
        user,
      },
    ])

    expect(friend).toEqual({
      friendsSince: new Date('2026-01-02T00:00:00.000Z'),
      presence: {
        lastActiveAt: new Date('2026-03-04T00:00:00.000Z'),
        nowPlaying,
        status: 'online',
      },
      user,
    })
  })

  it.each(['away', 'offline'])('accepts the %s status', (status) => {
    const [friend] = friendsSchema.parse([
      {
        friendsSince: '2026-01-02',
        presence: { lastActiveAt: null, nowPlaying: null, status },
        user,
      },
    ])

    expect(friend?.presence.status).toBe(status)
  })

  it('rejects an unknown presence status', () => {
    expect(() =>
      friendsSchema.parse([
        {
          friendsSince: '2026-01-02',
          presence: { lastActiveAt: null, nowPlaying: null, status: 'busy' },
          user,
        },
      ]),
    ).toThrow()
  })
})

describe('friendRequestsSchema', () => {
  it('keeps the request id, its date and the other user', () => {
    expect(
      friendRequestsSchema.parse([
        { createdAt: '2026-05-06T00:00:00.000Z', id: 'r1', user },
      ]),
    ).toEqual([
      { createdAt: new Date('2026-05-06T00:00:00.000Z'), id: 'r1', user },
    ])
  })
})

describe('sendFriendRequestSchema', () => {
  it.each(['pending', 'accepted'])('keeps the %s status', (status) => {
    expect(sendFriendRequestSchema.parse({ status })).toEqual({ status })
  })

  it('rejects any other status', () => {
    expect(() =>
      sendFriendRequestSchema.parse({ status: 'declined' }),
    ).toThrow()
  })
})
