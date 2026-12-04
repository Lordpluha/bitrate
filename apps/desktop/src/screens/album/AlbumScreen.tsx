import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { albumQuery } from '@/entities/album/api/albumQuery'
import { NotFoundScreen } from '@/screens/not-found/NotFoundScreen'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { AlbumContent } from './AlbumContent'

const route = getRouteApi('/main/album/$id')

/** `Album`: loading, error and not-found states around the album page. */
export const AlbumScreen = () => {
  const { id } = route.useParams()
  const album = useQuery(albumQuery(id))

  return (
    <QueryBoundary loading={<CollectionSkeleton />} notFound={<NotFoundScreen />} query={album}>
      {(data) => <AlbumContent album={data} />}
    </QueryBoundary>
  )
}
