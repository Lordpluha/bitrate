import { describe, expect, it } from 'vitest'
import { toTrackManifest } from './toTrackManifest'

const dto = {
  version: 1,
  timescale: 48_000,
  durationTicks: 960_000,
  durationMs: 20_000,
  renditions: [
    {
      bitrate: 128,
      codec: 'mp4a.40.2',
      size: 4096,
      initRange: [0, 611],
      fragments: [[0, 480_000, 612, 1200]],
    },
  ],
}

type Numbers = readonly (number | undefined)[]

/** The DTO with one rendition's range or fragment replaced by a malformed one. */
const withRendition = (patch: { initRange?: Numbers; fragments?: readonly Numbers[] }) =>
  ({ ...dto, renditions: [{ ...dto.renditions[0], ...patch }] }) as unknown as typeof dto

describe('toTrackManifest', () => {
  it('turns API arrays into the tuples the player reads', () => {
    const manifest = toTrackManifest(dto)
    expect(manifest.renditions[0]?.initRange).toEqual([0, 611])
    expect(manifest.renditions[0]?.fragments[0]).toEqual([0, 480_000, 612, 1200])
    expect(manifest.renditions[0]?.encryption).toBeNull()
  })

  it('rejects a malformed range instead of passing it on', () => {
    const broken = { ...dto, renditions: [{ ...dto.renditions[0], initRange: [0] }] }
    expect(() => toTrackManifest(broken as typeof dto)).toThrow('expected 2')
  })

  it('rejects an unknown manifest version', () => {
    expect(() => toTrackManifest({ ...dto, version: 2 })).toThrow('version 2')
  })

  it.each<[string, Numbers]>([
    ['too many numbers', [0, 611, 612]],
    ['a missing start', [undefined, 611]],
    ['a missing end', [0, undefined]],
  ])('rejects a range with %s', (_, initRange) => {
    expect(() => toTrackManifest(withRendition({ initRange }))).toThrow('expected 2')
  })

  it.each<[string, Numbers]>([
    ['too few numbers', [0, 480_000, 612]],
    ['too many numbers', [0, 480_000, 612, 1200, 1]],
    ['a missing start', [undefined, 480_000, 612, 1200]],
    ['a missing duration', [0, undefined, 612, 1200]],
    ['a missing offset', [0, 480_000, undefined, 1200]],
    ['a missing length', [0, 480_000, 612, undefined]],
  ])('rejects a fragment with %s', (_, fragment) => {
    expect(() => toTrackManifest(withRendition({ fragments: [fragment] }))).toThrow('expected 4')
  })
})
