import { Fragment } from 'react'
import { ROUTES } from '@/shared/config/routes'
import { AppLink } from '@/shared/ui/AppLink'
import type { PlayerArtist } from '../model/types'

export type ArtistCreditProps = {
  artists: PlayerArtist[]
  className?: string
}

/** The artists of a track, each linking to its page when the username is known. */
export const ArtistCredit = ({ artists, className }: ArtistCreditProps) => (
  <span className={className}>
    {artists.map((artist, index) => (
      <Fragment key={artist.id}>
        {index > 0 && ', '}
        {artist.username ? (
          <AppLink
            className="hover:text-foreground hover:underline"
            href={ROUTES.artist(artist.username)}
          >
            {artist.name}
          </AppLink>
        ) : (
          artist.name
        )}
      </Fragment>
    ))}
  </span>
)
