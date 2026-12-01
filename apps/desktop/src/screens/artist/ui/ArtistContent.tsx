import { useQuery } from '@tanstack/react-query'
import { Mic2 } from 'lucide-react'
import { artistAlbumsQuery } from '@/entities/artist/api/artistAlbumsQuery'
import { artistTopTracksQuery } from '@/entities/artist/api/artistTopTracksQuery'
import { FollowButton } from '@/features/follow-artist/FollowButton'
import { ShufflePlayButton } from '@/features/play-collection/ShufflePlayButton'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Artist } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from '@/shared/ui/StateMessage'
import { PlayButton } from '@/shared/ui/content/PlayButton'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import { ArtistHero } from './ArtistHero'
import { ArtistShelves } from './ArtistShelves'
import { Discography } from './Discography'
import { PopularTracks } from './PopularTracks'

export type ArtistContentProps = {
  artist: Artist
}

/** How many top tracks `Popular` lists. */
const POPULAR_COUNT = 5

/** A loaded artist: hero, play and follow, Popular beside Discography, then the extras. */
export const ArtistContent = ({ artist }: ArtistContentProps) => {
  const t = useT()
  const tracks = useQuery(artistTopTracksQuery(artist.id)).data ?? []
  const albums = useQuery(artistAlbumsQuery(artist.id))
  const player = usePlayCollection({
    context: { kind: 'artist', id: artist.id, name: artist.username },
    tracks,
  })
  const hasMusic = tracks.length > 0 || (albums.data?.length ?? 0) > 0

  return (
    <div className="flex flex-col gap-8 p-8">
      <ArtistHero artist={artist} />
      <div className="flex items-center gap-[18px]">
        <PlayButton
          disabled={tracks.length === 0}
          onClick={player.toggle}
          pauseLabel={t('content.pause')}
          playLabel={t('content.play')}
          playing={player.isPlaying}
        />
        <ShufflePlayButton player={player} />
        <FollowButton artistId={artist.id} />
      </div>
      {!hasMusic && !albums.isPending ? (
        <StateMessage
          description={t('content.artist.emptyDescription')}
          icon={Mic2}
          title={t('content.artist.emptyTitle')}
        />
      ) : (
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-8">
          <section className="flex flex-col gap-4">
            <SectionHeader title={t('content.artist.popular')} />
            <PopularTracks
              artistName={artist.username}
              player={player}
              tracks={tracks.slice(0, POPULAR_COUNT)}
            />
          </section>
          {albums.data && albums.data.length > 0 && <Discography albums={albums.data} />}
        </div>
      )}
      <ArtistShelves artistId={artist.id} name={artist.username} />
      {artist.bio && (
        <section className="flex max-w-[720px] flex-col gap-4">
          <SectionHeader title={t('content.artist.about')} />
          <p className="whitespace-pre-line rounded-2xl border border-border bg-card p-6 text-muted-foreground text-sm leading-relaxed">
            {artist.bio}
          </p>
        </section>
      )}
    </div>
  )
}
