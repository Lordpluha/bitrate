import type { AlbumResponse } from '@entities/Album'

/** What the public pages show of a release. */
export type PublicRelease = Pick<
  AlbumResponse,
  'cover' | 'description' | 'id' | 'releaseDate' | 'title'
> & { type: NonNullable<AlbumResponse['type']> }

/** What the public pages show of a track. */
export type PublicTrack = { duration: number | null; id: string; title: string }
