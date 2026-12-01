import type { Album } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'

/** The header's label for a release type; plain "Album" when the API did not say. */
export const useAlbumKind = () => {
  const t = useT()
  const labels = {
    ALBUM: t('content.kinds.album'),
    SINGLE: t('content.kinds.single'),
    EP: t('content.kinds.ep'),
    COMPILATION: t('content.kinds.compilation'),
  }
  return (type: Album['type']) => labels[type ?? 'ALBUM']
}
