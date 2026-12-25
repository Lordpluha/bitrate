import { describe, expect, it } from 'vitest'
import { mergePublicUserIntoAuthUser } from './hooks'
import {
  followingActivityResponseSchema,
  publicUserResponseSchema,
} from './userResponse.schema'

describe('publicUserResponseSchema', () => {
  it('accepts the public API projection without an email', () => {
    const user = publicUserResponseSchema.parse({
      avatar: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      description: null,
      id: 'user-1',
      updatedAt: '2026-01-01T00:00:00.000Z',
      username: 'listener',
    })

    expect(user.username).toBe('listener')
  })

  it('does not expose internal authentication state returned by an old API', () => {
    const user = publicUserResponseSchema.parse({
      avatar: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      description: null,
      email: 'private@example.com',
      failedLoginAttempts: 4,
      id: 'user-1',
      lockedUntil: '2026-01-02T00:00:00.000Z',
      twoFactorEnabled: true,
      updatedAt: '2026-01-01T00:00:00.000Z',
      username: 'listener',
    })

    expect(user).not.toHaveProperty('email')
    expect(user).not.toHaveProperty('failedLoginAttempts')
    expect(user).not.toHaveProperty('lockedUntil')
    expect(user).not.toHaveProperty('twoFactorEnabled')
  })

  it('updates public profile fields without discarding private auth cache fields', () => {
    const publicUser = publicUserResponseSchema.parse({
      avatar: '/static/users/avatars/new.png',
      createdAt: '2026-01-01T00:00:00.000Z',
      description: null,
      id: 'user-1',
      updatedAt: '2026-01-02T00:00:00.000Z',
      username: 'listener',
    })

    expect(
      mergePublicUserIntoAuthUser(
        { email: 'private@example.com', twoFactorEnabled: true },
        publicUser,
      ),
    ).toMatchObject({
      avatar: '/static/users/avatars/new.png',
      email: 'private@example.com',
      twoFactorEnabled: true,
    })
  })

  it.each([null, undefined, 'signed-out'])(
    'leaves a cache without a user object (%j) untouched',
    (current) => {
      const publicUser = publicUserResponseSchema.parse({
        avatar: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        description: null,
        id: 'user-1',
        updatedAt: '2026-01-01T00:00:00.000Z',
        username: 'listener',
      })

      expect(mergePublicUserIntoAuthUser(current, publicUser)).toBe(current)
    },
  )
})

describe('followingActivityResponseSchema', () => {
  it('keeps who listened, to what and when, and drops private user fields', () => {
    const [activity] = followingActivityResponseSchema.parse([
      {
        listenedAt: '2026-10-14T10:00:00.000Z',
        track: {
          artistId: 'artist-1',
          cover: null,
          id: 'track-1',
          title: 'Song',
          playCount: 3,
        },
        user: {
          avatar: null,
          email: 'private@example.com',
          id: 'user-1',
          username: 'friend',
        },
      },
    ])

    expect(activity?.listenedAt).toEqual(new Date('2026-10-14T10:00:00.000Z'))
    expect(activity?.track.title).toBe('Song')
    expect(activity?.user).not.toHaveProperty('email')
  })

  it("keeps the track's artist name and the listener's public profile", () => {
    const [activity] = followingActivityResponseSchema.parse([
      {
        listenedAt: '2026-10-14T10:00:00.000Z',
        track: {
          artist: { username: 'band' },
          artistId: 'artist-1',
          cover: null,
          id: 'track-1',
          title: 'Song',
        },
        user: { avatar: '/a.png', id: 'user-1', username: 'friend' },
      },
    ])

    expect(activity?.track.artist).toEqual({ username: 'band' })
    expect(activity?.user).toEqual({
      avatar: '/a.png',
      id: 'user-1',
      username: 'friend',
    })
  })
})
