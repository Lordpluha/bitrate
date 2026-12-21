import { describe, expect, it } from 'vitest'
import { trackManifestSchema } from './trackManifest.schema'
import {
  issuesOf,
  KEY_ID,
  makeManifest,
  makeRendition,
} from './trackManifest.schema.fixture'

const fragmentsPath = (index: number) => ['renditions', 0, 'fragments', index]

describe('trackManifestSchema rendition rules', () => {
  it('accepts an initialization range of a single byte', () => {
    const manifest = makeManifest()
    for (const rendition of manifest.renditions) rendition.initRange = [0, 0]

    expect(issuesOf(manifest)).toEqual([])
  })

  it('reports an initialization range whose end precedes its start', () => {
    const manifest = makeManifest()
    manifest.renditions[0] = { ...makeRendition(128), initRange: [1, 0] }

    expect(issuesOf(manifest)).toContainEqual({
      path: ['renditions', 0, 'initRange'],
      message: 'Range end must not precede start',
    })
  })

  it('trims the codec of every rendition', () => {
    const manifest = makeManifest()
    for (const rendition of manifest.renditions) rendition.codec = ' mp4a.40.2 '

    const parsed = trackManifestSchema.parse(manifest)

    expect(parsed.renditions.map(({ codec }) => codec)).toEqual([
      'mp4a.40.2',
      'mp4a.40.2',
    ])
  })

  it('rejects a whitespace-only codec on every rendition', () => {
    const manifest = makeManifest()
    for (const rendition of manifest.renditions) rendition.codec = '   '

    expect(trackManifestSchema.safeParse(manifest).success).toBe(false)
  })

  it.each([
    ['with a leading non-hex prefix', `zz${KEY_ID}`],
    ['with a trailing non-hex suffix', `${KEY_ID}zz`],
  ])('rejects a key id %s', (_label, keyId) => {
    const manifest = makeManifest([
      { ...makeRendition(128), encryption: { scheme: 'cbcs', keyId } },
    ])

    expect(trackManifestSchema.safeParse(manifest).success).toBe(false)
  })

  it('reports an initialization range that reaches the rendition size', () => {
    const manifest = makeManifest([makeRendition(128)])
    const rendition = makeRendition(128)
    manifest.renditions[0] = { ...rendition, initRange: [0, rendition.size] }

    expect(issuesOf(manifest)).toContainEqual({
      path: ['renditions', 0, 'initRange'],
      message: 'Initialization range exceeds rendition size',
    })
  })

  it('reports a timeline that does not start at zero', () => {
    const manifest = makeManifest([
      makeRendition(128, [
        [1, 48_000],
        [48_001, 47_999],
      ]),
    ])

    expect(issuesOf(manifest)).toEqual([
      {
        path: fragmentsPath(0),
        message: 'Fragment timelines must be contiguous and start at zero',
      },
    ])
  })

  it('reports a fragment whose bytes run past the rendition size', () => {
    const manifest = makeManifest([makeRendition(128)])
    const fragment = manifest.renditions[0]?.fragments[1]
    if (fragment) fragment[3] = 100

    expect(issuesOf(manifest)).toEqual([
      {
        path: fragmentsPath(1),
        message: 'Fragment byte range exceeds rendition size',
      },
    ])
  })

  it('reports a fragment that starts on the last initialization byte', () => {
    const manifest = makeManifest([makeRendition(128)])
    const fragment = manifest.renditions[0]?.fragments[0]
    if (fragment) fragment[2] = 99

    expect(issuesOf(manifest)).toEqual([
      {
        path: fragmentsPath(0),
        message: 'Fragment byte ranges must be ordered and non-overlapping',
      },
    ])
  })

  it('reports a timeline beyond safe integer precision', () => {
    const half = 2 ** 52
    const manifest = makeManifest([
      makeRendition(128, [
        [0, half],
        [half, half],
      ]),
    ])

    expect(issuesOf(manifest)).toContainEqual({
      path: fragmentsPath(1),
      message: 'Fragment timeline exceeds safe integer precision',
    })
  })

  it('still runs the manifest rules after a rendition rule fails', () => {
    const manifest = makeManifest([makeRendition(128)])
    const fragment = manifest.renditions[0]?.fragments[0]
    if (fragment) fragment[2] = 99
    manifest.durationMs = 3_000

    expect(issuesOf(manifest)).toEqual([
      {
        path: fragmentsPath(0),
        message: 'Fragment byte ranges must be ordered and non-overlapping',
      },
      { path: ['durationMs'], message: 'Manifest durations are inconsistent' },
    ])
  })
})
