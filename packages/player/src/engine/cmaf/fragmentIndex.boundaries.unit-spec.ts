import { describe, expect, it } from 'vitest'

import {
  findFragmentIndexAt,
  findFragmentIndexForSeek,
  getBufferedAhead,
  isTimeRangeBuffered,
  resolveFragment,
} from './fragmentIndex'
import type { ManifestRendition, TrackManifest } from './manifest'

type FragmentEntry = ManifestRendition['fragments'][number]

/** Timescale 100: a fragment of 100 ticks lasts exactly one second. */
const buildManifest = (fragments: FragmentEntry[]): TrackManifest => ({
  version: 1,
  timescale: 100,
  durationTicks: 500,
  durationMs: 5_000,
  renditions: [{ bitrate: 128, codec: 'mp4a.40.2', size: 100, initRange: [0, 9], fragments }],
})

/** Five contiguous one-second fragments covering 0–5 s. */
const manifest = buildManifest(
  Array.from({ length: 5 }, (_, index): FragmentEntry => [index * 100, 100, index * 10, 10]),
)
const rendition = manifest.renditions[0]
if (!rendition) throw new Error('Missing rendition fixture')

const ranges = (windows: [number, number][]): TimeRanges => {
  const getWindow = (index: number) => {
    const window = windows[index]
    if (!window) throw new RangeError(`Missing buffered range ${index}`)
    return window
  }

  return {
    length: windows.length,
    start: (index: number) => getWindow(index)[0],
    end: (index: number) => getWindow(index)[1],
  } as TimeRanges
}

const seek = (buffered: [number, number][], timeSeconds: number) =>
  findFragmentIndexForSeek({ buffered: ranges(buffered), manifest, rendition, timeSeconds })

describe('resolveFragment timing', () => {
  it('converts a later fragment start from ticks to seconds', () => {
    expect(resolveFragment({ manifest, rendition, index: 3 })).toMatchObject({
      startSeconds: 3,
      endSeconds: 4,
    })
  })
})

describe('findFragmentIndexAt with a gap in the index', () => {
  it('resolves a time inside the gap to the following fragment', () => {
    const gapped = buildManifest([
      [0, 100, 0, 10],
      [200, 100, 10, 10],
      [400, 100, 20, 10],
    ])
    const gappedRendition = gapped.renditions[0]
    if (!gappedRendition) throw new Error('Missing rendition fixture')

    expect(
      findFragmentIndexAt({ manifest: gapped, rendition: gappedRendition, timeSeconds: 1.5 }),
    ).toBe(1)
  })
})

describe('findFragmentIndexForSeek boundaries', () => {
  it('starts at the target when the play head sits just before the retained range', () => {
    expect(seek([[2.005, 5]], 2)).toBe(2)
  })

  it('starts at the target when the play head sits just past the retained range', () => {
    expect(seek([[2, 2.995]], 2.998)).toBe(2)
  })

  it('skips buffered fragments when the play head sits exactly on the range start', () => {
    expect(seek([[2, 5]], 2)).toBe(5)
  })

  it('skips buffered fragments when the play head sits exactly on the range end', () => {
    expect(seek([[2, 2.995]], 2.995)).toBe(3)
  })

  it('skips buffered fragments from the very first one', () => {
    expect(seek([[0, 2.5]], 0)).toBe(2)
  })
})

describe('isTimeRangeBuffered tolerance', () => {
  it('accepts a range starting up to 10 ms after the fragment', () => {
    expect(isTimeRangeBuffered(ranges([[2.01, 10]]), 2, 5)).toBe(true)
    expect(isTimeRangeBuffered(ranges([[2.02, 10]]), 2, 5)).toBe(false)
  })

  it('accepts a range ending up to 10 ms before the fragment', () => {
    expect(isTimeRangeBuffered(ranges([[0, 2.99]]), 1, 3)).toBe(true)
    expect(isTimeRangeBuffered(ranges([[0, 2.98]]), 1, 3)).toBe(false)
  })
})

describe('getBufferedAhead boundaries', () => {
  it('measures from a play head sitting exactly on the range start', () => {
    expect(getBufferedAhead(ranges([[10, 30]]), 10)).toBe(20)
  })
})
