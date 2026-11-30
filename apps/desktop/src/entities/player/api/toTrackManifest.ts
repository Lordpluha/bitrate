import type { ManifestRendition, TrackManifest } from '@bitrate/player/contract'
import type { ApiSchema } from '@/shared/api/types'

type ManifestDto = ApiSchema<'TrackManifestEntity'>
type RenditionDto = ManifestDto['renditions'][number]
type Fragment = ManifestRendition['fragments'][number]

const pair = (value: readonly number[]): readonly [number, number] => {
  const [first, second] = value
  if (value.length !== 2 || first === undefined || second === undefined) {
    throw new Error(`Manifest range has ${value.length} numbers, expected 2`)
  }
  return [first, second]
}

const fragment = (value: readonly number[]): Fragment => {
  const [start, duration, offset, length] = value
  if (
    value.length !== 4 ||
    start === undefined ||
    duration === undefined ||
    offset === undefined ||
    length === undefined
  ) {
    throw new Error(`Manifest fragment has ${value.length} numbers, expected 4`)
  }
  return [start, duration, offset, length]
}

const rendition = (dto: RenditionDto): ManifestRendition => ({
  bitrate: dto.bitrate,
  codec: dto.codec,
  size: dto.size,
  initRange: pair(dto.initRange),
  fragments: dto.fragments.map(fragment),
  encryption: dto.encryption ?? null,
})

/**
 * The player's manifest from the API's. The OpenAPI contract types ranges and fragments as
 * plain number arrays; the player needs fixed-length tuples, so each is checked rather than
 * cast, and a malformed manifest fails here with a clear message instead of deep in the engine.
 */
export const toTrackManifest = (dto: ManifestDto): TrackManifest => {
  if (dto.version !== 1) throw new Error(`Unsupported manifest version ${dto.version}`)
  return {
    version: 1,
    timescale: dto.timescale,
    durationTicks: dto.durationTicks,
    durationMs: dto.durationMs,
    renditions: dto.renditions.map(rendition),
  }
}
