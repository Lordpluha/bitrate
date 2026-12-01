import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { playlistQuery } from '@/entities/playlist/api/playlistQuery'
import { NotFoundScreen } from '@/screens/not-found/NotFoundScreen'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { PlaylistContent } from './PlaylistContent'

const route = getRouteApi('/main/playlist/$id')

/** `Playlist`: loading, error and not-found (missing or private) around the playlist page. */
export const PlaylistScreen = () => {
  const { id } = route.useParams()
  const playlist = useQuery(playlistQuery(id))

  return (
    <QueryBoundary loading={<CollectionSkeleton />} notFound={<NotFoundScreen />} query={playlist}>
      {(data) => <PlaylistContent playlist={data} />}
    </QueryBoundary>
  )
}
