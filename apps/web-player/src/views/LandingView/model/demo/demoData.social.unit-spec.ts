import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

type DemoData = typeof import('./demoData')

/** The visit moment; the demo library stamps its times relative to it at import. */
const NOW = Date.parse('2026-06-15T12:00:00.000Z')
const DAY = 60 * 24

/** Minutes between a stamp and the visit; a missing stamp reads as NaN. */
const minutesBefore = (moment: string | Date | null) =>
  moment === null ? Number.NaN : (NOW - new Date(moment).getTime()) / 60_000

let demo: DemoData

const artistName = (artistId: string) =>
  demo.DEMO_ARTISTS.find((artist) => artist.id === artistId)?.username

beforeAll(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  vi.resetModules()
  demo = await import('./demoData')
})

afterAll(() => {
  vi.useRealTimers()
})

describe('DEMO_FRIENDS', () => {
  it('lists listening friends first, then online, away and offline ones', () => {
    expect(
      demo.DEMO_FRIENDS.map((friend) => [
        friend.user.id,
        friend.presence.status,
        friend.presence.nowPlaying !== null,
      ]),
    ).toEqual([
      ['f1', 'online', true],
      ['f3', 'online', true],
      ['f2', 'online', false],
      ['f4', 'away', false],
      ['f5', 'offline', false],
      ['f6', 'offline', false],
    ])
  })

  it('shows what each listening friend plays, credited to the track’s artist', () => {
    const [first, second] = demo.DEMO_FRIENDS
    const firstTrack = demo.demoTrack(1)
    expect(first?.presence.nowPlaying).toEqual({
      artist: {
        id: firstTrack.artistId,
        username: artistName(firstTrack.artistId),
      },
      cover: firstTrack.cover,
      id: firstTrack.id,
      title: firstTrack.title,
    })
    expect(first?.presence.nowPlaying?.artist.username).toBe('Mira Sol')
    const secondTrack = demo.demoTrack(4)
    expect(second?.presence.nowPlaying?.id).toBe(secondTrack.id)
    expect(second?.presence.nowPlaying?.artist).toEqual({
      id: secondTrack.artistId,
      username: artistName(secondTrack.artistId),
    })
  })

  it('stamps when each friend was last active, from seconds to over a day ago', () => {
    expect(
      demo.DEMO_FRIENDS.map((friend) =>
        minutesBefore(friend.presence.lastActiveAt),
      ),
    ).toEqual([0.2, 0.5, 1, 12, 120, 60 * 25])
  })

  it('makes friendships ten days younger down the list', () => {
    expect(
      demo.DEMO_FRIENDS.map((friend) => minutesBefore(friend.friendsSince)),
    ).toEqual([90, 80, 70, 60, 50, 40].map((days) => DAY * days))
  })
})

describe('DEMO_ACTIVITY', () => {
  it('lists five recent plays by followed people, newest first', () => {
    const activity = demo.DEMO_ACTIVITY
    expect(activity.map((entry) => minutesBefore(entry.listenedAt))).toEqual([
      2,
      12,
      75,
      180,
      60 * 26,
    ])
    expect(activity.map((entry) => entry.user.id)).toEqual([
      'f1',
      'f2',
      'f3',
      'f4',
      'f5',
    ])
  })

  it('describes each played track with its artist', () => {
    demo.DEMO_ACTIVITY.forEach((entry, index) => {
      const track = demo.demoTrack(index + 2)
      expect(entry.track).toEqual({
        artist: { username: artistName(track.artistId) },
        artistId: track.artistId,
        cover: track.cover,
        id: track.id,
        title: track.title,
      })
    })
  })
})

describe('DEMO_HISTORY', () => {
  it('lists today’s plays first, then yesterday’s, newest first', () => {
    expect(
      demo.DEMO_HISTORY.map((entry) => minutesBefore(entry.listenedAt)),
    ).toEqual([30, 70, 140, DAY + 60, DAY + 180])
    expect(demo.DEMO_HISTORY.map((entry) => entry.id)).toEqual([
      'demo-h0',
      'demo-h1',
      'demo-h2',
      'demo-h3',
      'demo-h4',
    ])
  })

  it('carries the played track with its artist, cover and length', () => {
    demo.DEMO_HISTORY.forEach((entry, index) => {
      const track = demo.demoTrack(index)
      expect(entry.trackId).toBe(track.id)
      expect(entry.track).toEqual({
        artist: {
          avatar: null,
          id: track.artistId,
          username: artistName(track.artistId),
        },
        artistId: track.artistId,
        cover: track.cover,
        duration: track.duration,
        id: track.id,
        title: track.title,
      })
    })
  })
})
