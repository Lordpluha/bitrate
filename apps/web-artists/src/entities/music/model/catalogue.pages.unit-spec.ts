import { describe, expect, it } from 'vitest'
import {
  musicCountsSchema,
  musicReleasePageSchema,
  musicTrackPageSchema,
} from './catalogue'
import { page, release, track } from './catalogue.pages.fixture'

const trackPage = (patch: Record<string, unknown>, paging = page) =>
  musicTrackPageSchema.safeParse({ data: [{ ...track, ...patch }], ...paging })
const releasePage = (patch: Record<string, unknown>, paging = page) =>
  musicReleasePageSchema.safeParse({
    data: [{ ...release, ...patch }],
    ...paging,
  })

describe('musicTrackPageSchema', () => {
  it('keeps every track field and the paging', () => {
    expect(trackPage({}).data).toEqual({ data: [track], ...page })
  })

  it('treats missing change flags from older API builds as false', () => {
    const older = {
      ...track,
      acceptsChanges: undefined,
      hasPendingChanges: undefined,
    }
    const parsed = musicTrackPageSchema.parse({ data: [older], ...page })

    expect(parsed.data[0]).toMatchObject({
      acceptsChanges: false,
      hasPendingChanges: false,
    })
  })

  it('accepts a track outside any release', () => {
    expect(trackPage({ release: null }).success).toBe(true)
  })

  it('rejects an update time without a valid offset', () => {
    expect(trackPage({ updatedAt: 'yesterday' }).success).toBe(false)
  })

  it.each([
    '/covers/a.webp',
    'https://cdn.bitrate.me/a.webp',
    'http://cdn.bitrate.me/a.webp',
    null,
  ])('accepts media at %s', (cover) => {
    expect(trackPage({ cover }).success).toBe(true)
  })

  it.each([
    '//evil.example/a.webp',
    'javascript:alert(1)',
    'ftp://cdn.bitrate.me/a.webp',
    'covers/a.webp',
  ])('rejects media at %s', (cover) => {
    expect(trackPage({ cover }).success).toBe(false)
  })
})

describe('musicReleasePageSchema', () => {
  it('keeps every release field and the paging', () => {
    expect(releasePage({}).data).toEqual({ data: [release], ...page })
  })

  it('treats missing change flags from older API builds as false', () => {
    const older = {
      ...release,
      acceptsChanges: undefined,
      hasPendingChanges: undefined,
    }
    const parsed = musicReleasePageSchema.parse({ data: [older], ...page })

    expect(parsed.data[0]).toMatchObject({
      acceptsChanges: false,
      hasPendingChanges: false,
    })
  })

  it.each(['SINGLE', 'ALBUM', 'COMPILATION'])('accepts a %s', (type) => {
    expect(releasePage({ type }).success).toBe(true)
  })

  it('rejects an unknown release type', () => {
    expect(releasePage({ type: 'MIXTAPE' }).success).toBe(false)
  })

  it('accepts an unscheduled release', () => {
    expect(releasePage({ scheduledAt: null }).success).toBe(true)
  })
})

describe('paging', () => {
  it.each([1, 100])('accepts a limit of %i', (limit) => {
    expect(releasePage({}, { ...page, limit }).success).toBe(true)
  })

  it.each([0, 101])('rejects a limit of %i', (limit) => {
    expect(trackPage({}, { ...page, limit }).success).toBe(false)
  })

  it('rejects a negative total and a page below one', () => {
    expect(trackPage({}, { ...page, total: -1 }).success).toBe(false)
    expect(trackPage({}, { ...page, page: 0 }).success).toBe(false)
  })
})

describe('musicCountsSchema', () => {
  it('keeps both counts', () => {
    expect(musicCountsSchema.parse({ tracks: 3, releases: 1 })).toEqual({
      tracks: 3,
      releases: 1,
    })
  })

  it('rejects a negative count', () => {
    expect(
      musicCountsSchema.safeParse({ tracks: -1, releases: 0 }).success,
    ).toBe(false)
  })
})
