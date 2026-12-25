import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

type DemoData = typeof import('./demoData')

/** The visit moment; the demo library stamps its times relative to it at import. */
const NOW = Date.parse('2026-06-15T12:00:00.000Z')
const DAY = 60 * 24

const minutesBefore = (iso: string) => (NOW - Date.parse(iso)) / 60_000

let demo: DemoData

beforeAll(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  vi.resetModules()
  demo = await import('./demoData')
})

afterAll(() => {
  vi.useRealTimers()
})

describe('DEMO_ARTISTS', () => {
  it('lists six distinct artists with their profile fields', () => {
    expect(demo.DEMO_ARTISTS.map((artist) => artist.id)).toEqual([
      'ar1',
      'ar2',
      'ar3',
      'ar4',
      'ar5',
      'ar6',
    ])
    for (const artist of demo.DEMO_ARTISTS) {
      expect(artist.username).not.toBe('')
      expect(artist.avatar).toMatch(/^\/images\/avatars\//)
      expect(artist.backgroundImage).toBeNull()
      expect(artist.bio).toContain(artist.username)
    }
  })

  it('ranks artists by monthly listeners, 21K apart', () => {
    expect(demo.DEMO_ARTISTS.map((artist) => artist.monthlyListeners)).toEqual([
      182_000, 161_000, 140_000, 119_000, 98_000, 77_000,
    ])
  })

  it('verifies every other artist, starting with the first', () => {
    expect(demo.DEMO_ARTISTS.map((artist) => artist.verified)).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
    ])
  })
})

describe('DEMO_TRACK_LIST', () => {
  it('numbers eight clean tracks from one', () => {
    const tracks = demo.DEMO_TRACK_LIST
    expect(tracks.map((track) => track.id)).toEqual(
      Array.from({ length: 8 }, (_, index) => `demo-t${index + 1}`),
    )
    expect(tracks.map((track) => track.trackNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ])
    expect(tracks.every((track) => track.explicit === false)).toBe(true)
  })

  it('gives each track its own length, 17 s longer than the previous one', () => {
    expect(demo.DEMO_TRACK_LIST.map((track) => track.duration)).toEqual([
      182, 199, 216, 233, 250, 267, 284, 301,
    ])
  })

  it('orders tracks from the most to the least played and popular', () => {
    const tracks = demo.DEMO_TRACK_LIST
    expect(tracks[0]?.playCount).toBe(9_800_000)
    expect(tracks[7]?.playCount).toBe(4_900_000)
    expect(tracks[0]?.popularity).toBe(90)
    expect(tracks[7]?.popularity).toBe(55)
  })

  it('dates tracks days and months before the visit', () => {
    const tracks = demo.DEMO_TRACK_LIST
    expect(tracks.map((track) => minutesBefore(track.createdAt))).toEqual(
      tracks.map((_, index) => DAY * (20 + index)),
    )
    expect(
      tracks.map((track) => minutesBefore(track.publishedAt ?? '')),
    ).toEqual(tracks.map((_, index) => DAY * (120 + index * 30)))
    expect(
      tracks.map((track) => minutesBefore(track.releaseDate ?? '')),
    ).toEqual(tracks.map((_, index) => DAY * (120 + index * 30)))
    for (const track of tracks) {
      expect(minutesBefore(track.updatedAt)).toBe(DAY * 10)
    }
  })

  it('credits each track to a demo artist', () => {
    const artistIds = demo.DEMO_ARTISTS.map((artist) => artist.id)
    for (const track of demo.DEMO_TRACK_LIST) {
      expect(artistIds).toContain(track.artistId)
    }
  })
})

describe('demoTrack', () => {
  it('wraps any position onto the fixed list', () => {
    expect(demo.demoTrack(0).id).toBe('demo-t1')
    expect(demo.demoTrack(9).id).toBe('demo-t2')
  })
})

describe('DEMO_ME', () => {
  it('is a year-old, verified account that needs no legal or 2FA step', () => {
    expect(minutesBefore(demo.DEMO_ME.createdAt)).toBe(DAY * 365)
    expect(minutesBefore(demo.DEMO_ME.emailVerifiedAt)).toBe(DAY * 365)
    expect(minutesBefore(demo.DEMO_ME.updatedAt)).toBe(DAY)
    expect(demo.DEMO_ME.legalAcceptanceRequired).toBe(false)
    expect(demo.DEMO_ME.twoFactorEnabled).toBe(false)
    expect(demo.DEMO_ME.id).toBe('demo-u1')
  })
})

describe('DEMO_PLAYLISTS', () => {
  it('lists the listener’s four public playlists with their track counts', () => {
    const playlists = demo.DEMO_PLAYLISTS
    expect(playlists.map((playlist) => playlist.id)).toEqual([
      'demo-p1',
      'demo-p2',
      'demo-p3',
      'demo-p4',
    ])
    expect(playlists.map((playlist) => playlist._count.tracks)).toEqual([
      6, 5, 3, 8,
    ])
    for (const playlist of playlists) {
      expect(playlist.title).not.toBe('')
      expect(playlist.isPublic).toBe(true)
      expect(playlist.cover).toMatch(/^\/images\//)
      expect(playlist.user).toEqual({
        avatar: null,
        id: demo.DEMO_ME.id,
        username: demo.DEMO_ME.username,
      })
      expect(playlist.userId).toBe(demo.DEMO_ME.id)
      expect(minutesBefore(playlist.updatedAt)).toBe(DAY * 3)
    }
  })

  it('creates playlists ten days apart, oldest first', () => {
    expect(
      demo.DEMO_PLAYLISTS.map((playlist) => minutesBefore(playlist.createdAt)),
    ).toEqual([DAY * 50, DAY * 40, DAY * 30, DAY * 20])
  })
})

describe('DEMO_CATEGORIES', () => {
  it('offers ten browse categories, each with its own slug and colour', () => {
    const categories = demo.DEMO_CATEGORIES
    expect(categories).toHaveLength(10)
    expect(new Set(categories.map((category) => category.slug)).size).toBe(10)
    for (const category of categories) {
      expect(category.slug).not.toBe('')
      expect(category.name).not.toBe('')
      expect(category.id).toBe(`demo-c-${category.slug}`)
      expect(category.color).toMatch(/^#[0-9a-f]{6}$/)
      expect(category._count).toEqual({ albums: 12, artists: 40, tracks: 320 })
    }
  })
})
