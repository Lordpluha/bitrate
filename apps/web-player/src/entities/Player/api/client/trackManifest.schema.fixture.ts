import { trackManifestSchema } from './trackManifest.schema'

/** `[startTicks, durationTicks]` of one fragment. */
type FragmentTiming = readonly [number, number]

interface RenditionFixture {
  bitrate: number
  codec: string
  size: number
  initRange: number[]
  fragments: number[][]
  encryption?: { scheme: string; keyId: string } | null
}

interface ManifestFixture {
  version: number
  timescale: number
  durationTicks: number
  durationMs: number
  renditions: RenditionFixture[]
}

interface IssueSummary {
  path: PropertyKey[]
  message: string
}

export const KEY_ID = '0123456789abcdef0123456789abcdef'

/** 48 kHz timeline of two seconds, split into two equal fragments. */
const DEFAULT_TIMINGS: FragmentTiming[] = [
  [0, 48_000],
  [48_000, 48_000],
]

/** A rendition whose 40-byte fragments follow a 100-byte init segment. */
export const makeRendition = (
  bitrate: number,
  timings: FragmentTiming[] = DEFAULT_TIMINGS,
): RenditionFixture => ({
  bitrate,
  codec: 'mp4a.40.2',
  size: 100 + timings.length * 40,
  initRange: [0, 99],
  fragments: timings.map(([start, duration], index) => [
    start,
    duration,
    100 + index * 40,
    40,
  ]),
})

export const makeManifest = (
  renditions: RenditionFixture[] = [makeRendition(128), makeRendition(320)],
): ManifestFixture => ({
  version: 1,
  timescale: 48_000,
  durationTicks: 96_000,
  durationMs: 2_000,
  renditions,
})

export const issuesOf = (value: ManifestFixture): IssueSummary[] => {
  const result = trackManifestSchema.safeParse(value)
  if (result.success) return []
  return result.error.issues.map(({ path, message }) => ({ path, message }))
}
