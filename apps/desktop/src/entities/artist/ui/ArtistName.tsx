import { useQuery } from '@tanstack/react-query'
import type { ArtistRef } from '@/shared/api/schemas/common'
import { ROUTES } from '@/shared/config/routes'
import { AppLink } from '@/shared/ui/AppLink'
import { artistQuery } from '../api/artistQuery'

export type ArtistNameProps = {
  artistId: string
  /** The artist when the payload embedded it; otherwise it is looked up (and cached) by id. */
  artist?: ArtistRef
  className?: string
}

/** A track's artist, linking to the artist page. */
export const ArtistName = ({ artistId, artist, className }: ArtistNameProps) => {
  const lookup = useQuery({ ...artistQuery(artistId), enabled: !artist })
  const username = artist?.username ?? lookup.data?.username

  if (!username) return <span className={className}>&nbsp;</span>

  return (
    <AppLink
      className={`hover:text-foreground hover:underline ${className ?? ''}`}
      href={ROUTES.artist(username)}
    >
      {username}
    </AppLink>
  )
}
