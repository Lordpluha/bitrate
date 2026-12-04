import type { AlbumResponse } from '@entities/Album'
import type { PublicRelease } from '../model/publicRelease.types'

/** Drops what the pages do not show, lyrics above all, before it is sent to the browser. */
export const toPublicRelease = (album: AlbumResponse): PublicRelease => ({
  cover: album.cover,
  description: album.description,
  id: album.id,
  releaseDate: album.releaseDate,
  title: album.title,
  type: album.type ?? 'ALBUM',
})
