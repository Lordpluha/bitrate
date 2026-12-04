import type { TranslationKey } from '@/shared/i18n'
import type { AlbumResponse } from '../api/client/albumResponse.schema'

/** What a release calls itself: "Album", "Single", "EP", "Compilation". */
export const ALBUM_TYPE_LABEL = {
  ALBUM: 'album.type.album',
  COMPILATION: 'album.type.compilation',
  EP: 'album.type.ep',
  SINGLE: 'album.type.single',
} as const satisfies Record<NonNullable<AlbumResponse['type']>, TranslationKey>
