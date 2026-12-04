import { describe, expect, it } from 'vitest'
import type { Friend } from '@/shared/api/schemas/social'
import { presenceLine } from './presenceLine'

const friend = (presence: Friend['presence']): Friend => ({
  friendsSince: '2026-01-01T00:00:00.000Z',
  user: { id: 'u1', username: 'maya', avatar: null },
  presence,
})

const nowPlaying = {
  id: 't1',
  title: 'Afterglow',
  cover: null,
  artist: { id: 'a1', username: 'Nova & the Static' },
}

describe('presenceLine', () => {
  it('says what a friend is listening to, whatever their status', () => {
    expect(presenceLine(friend({ status: 'online', nowPlaying }))).toEqual({
      key: 'social.friends.listeningTo',
      params: { title: 'Afterglow', artist: 'Nova & the Static' },
    })
  })

  it('says online', () => {
    expect(presenceLine(friend({ status: 'online' }))).toEqual({
      key: 'social.friends.statusOnline',
    })
  })

  it('says since when someone is away, when known', () => {
    expect(
      presenceLine(friend({ status: 'away', lastActiveAt: '2026-12-01T11:48:00.000Z' })),
    ).toEqual({ key: 'social.friends.statusAway', since: '2026-12-01T11:48:00.000Z' })
    expect(presenceLine(friend({ status: 'away' }))).toEqual({
      key: 'social.friends.statusAwayNow',
    })
  })

  it('says when an offline friend was last seen, when known', () => {
    expect(
      presenceLine(friend({ status: 'offline', lastActiveAt: '2026-12-01T10:00:00.000Z' })),
    ).toEqual({ key: 'social.friends.lastSeen', since: '2026-12-01T10:00:00.000Z' })
    expect(presenceLine(friend({ status: 'offline', lastActiveAt: null }))).toEqual({
      key: 'social.friends.statusOffline',
    })
  })
})
