import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import {
  compilationSourceWhere,
  SOURCE_AVAILABILITY_SELECT,
  sourceAvailable,
} from './compilation-source'

const NOW = new Date('2026-06-01T12:00:00.000Z')

const available = {
  publishedAt: new Date('2026-05-01T00:00:00.000Z'),
  deletedAt: null,
  moderationBlockedAt: null,
  processingStatus: 'READY',
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
})

afterEach(() => {
  jest.useRealTimers()
})

describe('SOURCE_AVAILABILITY_SELECT', () => {
  it('selects every field sourceAvailable reads', () => {
    expect(SOURCE_AVAILABILITY_SELECT).toEqual({
      publishedAt: true,
      deletedAt: true,
      moderationBlockedAt: true,
      processingStatus: true,
    })
  })
})

describe('sourceAvailable', () => {
  it('accepts a published, live, ready recording', () => {
    expect(sourceAvailable(available)).toBe(true)
  })

  it('accepts a recording published exactly now', () => {
    expect(sourceAvailable({ ...available, publishedAt: new Date(NOW) })).toBe(true)
  })

  it.each([
    ['a missing source', null],
    ['an unpublished source', { ...available, publishedAt: null }],
    ['a future publication', { ...available, publishedAt: new Date(NOW.getTime() + 1) }],
    ['a deleted source', { ...available, deletedAt: NOW }],
    ['a moderation-blocked source', { ...available, moderationBlockedAt: NOW }],
    ['a source still processing', { ...available, processingStatus: 'PROCESSING' }],
  ])('rejects %s', (_reason, source) => {
    expect(sourceAvailable(source)).toBe(false)
  })
})

const originalRelease = {
  releases: {
    some: { reused: false, release: { ownerArtistId: 'artist-1', publishedAt: { not: null } } },
  },
}

describe('compilationSourceWhere', () => {
  it('requires a visible recording in a live owned release by default', () => {
    expect(compilationSourceWhere('artist-1')).toEqual({
      artistId: 'artist-1',
      deletedAt: null,
      moderationBlockedAt: null,
      processingStatus: 'READY',
      publishedAt: { lte: NOW },
      AND: [
        {
          releases: {
            some: {
              release: { ownerArtistId: 'artist-1', deletedAt: null, status: 'RELEASED' },
            },
          },
        },
        originalRelease,
      ],
    })
  })

  it('drops the visibility constraints when they are not required', () => {
    expect(compilationSourceWhere('artist-1', false)).toEqual({
      artistId: 'artist-1',
      deletedAt: null,
      moderationBlockedAt: null,
      processingStatus: 'READY',
      AND: [originalRelease],
    })
  })
})
