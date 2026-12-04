import { ALBUM_TYPE_LABEL } from '@entities/Album'
import { ROUTES } from '@shared/routes'
import { SectionHeader } from '@shared/ui'
import { MusicCardLg } from '@shared/ui/MusicCardLg'
import { getAlbumCoverUrl } from '@shared/utils/mediaUrl'
import { useI18n } from '@/shared/i18n'
import type { PublicRelease } from '../model/publicRelease.types'

type ReleaseGridProps = { albums: PublicRelease[]; title: string }

/** Releases as cards that link to their public pages, so a crawler can walk the catalogue. */
export const ReleaseGrid = ({ albums, title }: ReleaseGridProps) => {
  const { t } = useI18n()

  return (
    <section>
      <SectionHeader title={title} />
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {albums.map((album) => (
          <li key={album.id}>
            <MusicCardLg
              description={t(ALBUM_TYPE_LABEL[album.type])}
              href={ROUTES.publicAlbum(album.id)}
              id={album.id}
              imageUrl={getAlbumCoverUrl(album.cover)}
              name={album.title}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
