import { describe, expect, it } from '@jest/globals'
import { parseRendition } from './cmaf-manifest'
import type { StoredRendition } from './track-playback.types'

type Fragment = [number, number, number, number]
type ManifestOrNull = ReturnType<typeof parseRendition>

const FIRST: Fragment = [0, 100, 100, 400]
const SECOND: Fragment = [100, 100, 500, 500]

function rendition(overrides: Partial<StoredRendition> = {}): StoredRendition {
  return {
    bitrate: 128_000,
    codec: 'mp4a.40.2',
    size: 1_000,
    initRangeStart: 0,
    initRangeEnd: 99,
    fragments: [FIRST, SECOND],
    ...overrides,
  }
}

function withFragments(...fragments: unknown[]): ManifestOrNull {
  return parseRendition(rendition({ fragments }))
}

describe('parseRendition', () => {
  it('maps a trustworthy clear row to the public manifest shape', () => {
    expect(parseRendition(rendition())).toEqual({
      bitrate: 128_000,
      codec: 'mp4a.40.2',
      size: 1_000,
      initRange: [0, 99],
      fragments: [FIRST, SECOND],
      encryption: null,
    })
  })

  it('accepts an init range that starts after zero and spans a single byte', () => {
    expect(parseRendition(rendition({ initRangeStart: 50, initRangeEnd: 50 }))?.initRange).toEqual([
      50, 50,
    ])
  })

  it('describes encryption only when the track has a key id', () => {
    expect(parseRendition(rendition({ encrypted: true }), 'kid-1')?.encryption).toEqual({
      scheme: 'cbcs',
      keyId: 'kid-1',
    })
    expect(parseRendition(rendition({ encrypted: true }))).toBeNull()
  })

  describe('rejects rendition-level fields', () => {
    it.each<[string, Partial<StoredRendition>]>([
      ['a fractional bitrate', { bitrate: 1.5 }],
      ['a zero bitrate', { bitrate: 0 }],
      ['a missing size', { size: null }],
      ['a fractional size', { size: 1_000.5 }],
      ['a missing init start', { initRangeStart: null }],
      ['a missing init end', { initRangeEnd: null }],
      ['a fractional init start', { initRangeStart: 0.5 }],
      ['a negative init start', { initRangeStart: -1 }],
      ['an init end before its start', { initRangeStart: 50, initRangeEnd: 49 }],
      ['an init end far before its start', { initRangeStart: 50, initRangeEnd: 10 }],
      ['an init end at the file size', { initRangeEnd: 1_000 }],
      ['a missing codec', { codec: null }],
      ['a blank codec', { codec: '   ' }],
      ['non-array fragments', { fragments: 'nope' }],
      ['an empty fragment list', { fragments: [] }],
    ])('%s', (_label, overrides) => {
      expect(parseRendition(rendition(overrides))).toBeNull()
    })
  })

  describe('fragment tuples', () => {
    it('accepts a fragment at byte offset zero that ends exactly at the file size', () => {
      expect(withFragments([0, 100, 0, 1_000])?.fragments).toEqual([[0, 100, 0, 1_000]])
    })

    it('keeps only well-formed four-element tuples', () => {
      expect(withFragments([0, 100, 100, 400, 7])).toBeNull()
      expect(withFragments([0, 100, 100])).toBeNull()
      expect(withFragments(5)).toBeNull()
      expect(withFragments({ 0: 0, 1: 100, 2: 100, 3: 400, length: 4 })).toBeNull()
    })

    it.each<[string, Fragment]>([
      ['a fractional length', [0, 100, 100, 1.5]],
      ['a fractional start', [0.5, 100, 100, 400]],
      ['a negative start', [-1, 100, 100, 400]],
      ['a zero duration', [0, 0, 100, 400]],
      ['a negative offset', [0, 100, -1, 400]],
      ['a zero length', [0, 100, 100, 0]],
      ['bytes past the end of the file', [0, 100, 900, 200]],
    ])('rejects %s', (_label, fragment) => {
      expect(withFragments(fragment)).toBeNull()
    })

    it('rejects the whole rendition when any one fragment is invalid', () => {
      expect(withFragments(FIRST, [100, 100, 500, 0])).toBeNull()
    })
  })

  describe('contiguity', () => {
    it('rejects a gap in time even when bytes do not overlap', () => {
      expect(withFragments(FIRST, [150, 100, 500, 500])).toBeNull()
    })

    it('rejects overlapping bytes even when time is contiguous', () => {
      expect(withFragments(FIRST, [100, 100, 300, 100])).toBeNull()
    })

    it('accepts a byte gap between time-contiguous fragments', () => {
      expect(withFragments(FIRST, [100, 100, 600, 400])?.fragments).toHaveLength(2)
    })

    it('checks every neighbouring pair, not just the first', () => {
      expect(withFragments(FIRST, SECOND, [300, 100, 999, 1])).toBeNull()
    })
  })
})
