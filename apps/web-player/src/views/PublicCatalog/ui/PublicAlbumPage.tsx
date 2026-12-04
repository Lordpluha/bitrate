'use client'

import { ALBUM_TYPE_LABEL } from '@entities/Album'
import { ROUTES } from '@shared/routes'
import { StateMessage } from '@shared/ui'
import { CollectionHeader } from '@shared/ui/CollectionHeader'
import { getAlbumCoverUrl } from '@shared/utils/mediaUrl'
import { Disc3 } from 'lucide-react'
import Link from 'next/link'
import { useI18n } from '@/shared/i18n'
import type { PublicRelease, PublicTrack } from '../model/publicRelease.types'
import { ListenCta } from './ListenCta'
import { PublicTrackList } from './PublicTrackList'
import { ReleaseGrid } from './ReleaseGrid'

type PublicAlbumPageProps = {
  album: PublicRelease
  /** The album artist's username; null when the account is gone. */
  artistName: string | null
  /** The artist's other releases. */
  otherAlbums: PublicRelease[]
  tracks: PublicTrack[]
}

/** An album for a visitor without a session: what it is, its tracks, and the way in. */
export const PublicAlbumPage = ({
  album,
  artistName,
  otherAlbums,
  tracks,
}: PublicAlbumPageProps) => {
  const { t, tp } = useI18n()

  return (
    <article className="container flex flex-col gap-8 px-4 py-8">
      <CollectionHeader
        coverUrl={getAlbumCoverUrl(album.cover)}
        description={album.description}
        meta={[
          ...(album.releaseDate ? [album.releaseDate.slice(0, 4)] : []),
          tp({ count: tracks.length, key: 'common.songs' }),
        ]}
        owner={
          artistName ? (
            <Link
              className="hover:underline"
              href={ROUTES.publicArtist(artistName)}
            >
              {artistName}
            </Link>
          ) : null
        }
        title={album.title}
        type={t(ALBUM_TYPE_LABEL[album.type])}
      />
      <ListenCta />
      {tracks.length > 0 ? (
        <PublicTrackList tracks={tracks} />
      ) : (
        <StateMessage icon={Disc3} title={t('album.noTracks')} />
      )}
      {artistName && otherAlbums.length > 0 ? (
        <ReleaseGrid
          albums={otherAlbums}
          title={t('publicCatalog.moreFrom', { name: artistName })}
        />
      ) : null}
    </article>
  )
}
