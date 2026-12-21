import { describe, expect, it } from 'vitest'
import {
  issuesOf,
  KEY_ID,
  makeManifest,
  makeRendition,
} from './trackManifest.schema.fixture'

const encryption = { scheme: 'cbcs', keyId: KEY_ID }

describe('trackManifestSchema manifest rules', () => {
  it('tolerates a one-millisecond rounding gap in the duration', () => {
    const manifest = makeManifest()
    manifest.durationMs = 2_001

    expect(issuesOf(manifest)).toEqual([])
  })

  it('reports a duration that disagrees with the timeline', () => {
    const manifest = makeManifest()
    manifest.durationMs = 3_000

    expect(issuesOf(manifest)).toEqual([
      { path: ['durationMs'], message: 'Manifest durations are inconsistent' },
    ])
  })

  it('orders an encrypted rendition before a clear one of the next bitrate', () => {
    const manifest = makeManifest([
      { ...makeRendition(128), encryption },
      makeRendition(129),
    ])

    expect(issuesOf(manifest)).toEqual([])
  })

  it('reports a repeated rendition as a duplicate and as out of order', () => {
    const manifest = makeManifest([makeRendition(128), makeRendition(128)])
    const path = ['renditions', 1, 'bitrate']

    expect(issuesOf(manifest)).toEqual([
      { path, message: 'Rendition bitrates must be unique per encryption' },
      { path, message: 'Renditions must be ordered by increasing bitrate' },
    ])
  })

  it('reports a repeat that is not adjacent to its first occurrence', () => {
    const manifest = makeManifest([
      makeRendition(128),
      makeRendition(320),
      makeRendition(128),
    ])

    expect(issuesOf(manifest)).toContainEqual({
      path: ['renditions', 2, 'bitrate'],
      message: 'Rendition bitrates must be unique per encryption',
    })
  })

  it('reports a rendition whose codec differs from the first one', () => {
    const manifest = makeManifest()
    const second = manifest.renditions[1]
    if (second) second.codec = 'opus'

    expect(issuesOf(manifest)).toEqual([
      {
        path: ['renditions', 1, 'codec'],
        message: 'All renditions must use the same codec',
      },
    ])
  })

  it('reports a rendition with a different fragment count', () => {
    const manifest = makeManifest([
      makeRendition(128),
      makeRendition(320, [
        [0, 32_000],
        [32_000, 32_000],
        [64_000, 32_000],
      ]),
    ])

    expect(issuesOf(manifest)).toEqual([
      {
        path: ['renditions', 1, 'fragments'],
        message: 'Renditions must have aligned fragment counts',
      },
    ])
  })

  it('reports every fragment whose start or duration is not aligned', () => {
    const manifest = makeManifest([
      makeRendition(128, [
        [0, 32_000],
        [32_000, 32_000],
        [64_000, 32_000],
      ]),
      makeRendition(320, [
        [0, 16_000],
        [16_000, 32_000],
        [48_000, 48_000],
      ]),
    ])
    const message = 'Rendition fragment timelines must be aligned'

    expect(issuesOf(manifest)).toEqual([
      { path: ['renditions', 1, 'fragments', 0], message },
      { path: ['renditions', 1, 'fragments', 1], message },
      { path: ['renditions', 1, 'fragments', 2], message },
    ])
  })

  it('reports each rendition whose timeline stops short of the duration', () => {
    const shortTimings: [number, number][] = [
      [0, 48_000],
      [48_000, 47_000],
    ]
    const manifest = makeManifest([
      makeRendition(128, shortTimings),
      makeRendition(320, shortTimings),
    ])
    const message = 'Rendition timeline must cover the manifest duration'

    expect(issuesOf(manifest)).toEqual([
      { path: ['renditions', 0, 'fragments'], message },
      { path: ['renditions', 1, 'fragments'], message },
    ])
  })
})
