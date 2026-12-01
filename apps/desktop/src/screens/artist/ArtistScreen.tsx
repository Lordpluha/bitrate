import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { artistByUsernameQuery } from '@/entities/artist/api/artistByUsernameQuery'
import { NotFoundScreen } from '@/screens/not-found/NotFoundScreen'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { ArtistContent } from './ui/ArtistContent'
import { ArtistSkeleton } from './ui/ArtistSkeleton'

const route = getRouteApi('/main/artist/$username')

/** `Artist`: loading, error and not-found states around the artist page. */
export const ArtistScreen = () => {
  const t = useT()
  const { username } = route.useParams()
  const artist = useQuery(artistByUsernameQuery(username))

  return (
    <QueryBoundary
      error={(retry) => (
        <FailureState
          description={t('content.artist.errorDescription')}
          onRetry={retry}
          title={t('content.artist.errorTitle')}
        />
      )}
      loading={<ArtistSkeleton />}
      notFound={<NotFoundScreen />}
      query={artist}
    >
      {(data) => <ArtistContent artist={data} key={data.id} />}
    </QueryBoundary>
  )
}
