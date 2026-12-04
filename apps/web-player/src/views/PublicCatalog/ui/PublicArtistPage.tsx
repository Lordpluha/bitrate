'use client'

import { StateMessage } from '@shared/ui'
import { CollectionHeader } from '@shared/ui/CollectionHeader'
import { getArtistAvatarUrl } from '@shared/utils/mediaUrl'
import { Disc3 } from 'lucide-react'
import { useI18n } from '@/shared/i18n'
import type { PublicArtist } from '../model/publicArtist.types'
import type { PublicRelease } from '../model/publicRelease.types'
import { ListenCta } from './ListenCta'
import { ReleaseGrid } from './ReleaseGrid'

type PublicArtistPageProps = { albums: PublicRelease[]; artist: PublicArtist }

/** An artist for a visitor without a session: who they are, their releases, and the way in. */
export const PublicArtistPage = ({ albums, artist }: PublicArtistPageProps) => {
  const { t } = useI18n()

  return (
    <article className="container flex flex-col gap-8 px-4 py-8">
      <CollectionHeader
        coverUrl={getArtistAvatarUrl(artist.avatar)}
        description={artist.bio}
        meta={[]}
        title={artist.username}
        type={t('publicCatalog.artist')}
      />
      <ListenCta />
      {albums.length > 0 ? (
        <ReleaseGrid albums={albums} title={t('artist.discography')} />
      ) : (
        <StateMessage icon={Disc3} title={t('artist.noMusic')} />
      )}
    </article>
  )
}
