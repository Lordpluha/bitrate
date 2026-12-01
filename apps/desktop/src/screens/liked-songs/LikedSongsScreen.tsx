import { useQuery } from '@tanstack/react-query'
import { likedTracksQuery } from '@/entities/track/api/likedTracksQuery'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { LikedSongsContent } from './LikedSongsContent'

/** `Liked Songs`: every liked track as a playable collection. */
export const LikedSongsScreen = () => {
  const liked = useQuery(likedTracksQuery)

  return (
    <QueryBoundary loading={<CollectionSkeleton />} query={liked}>
      {(tracks) => <LikedSongsContent tracks={tracks} />}
    </QueryBoundary>
  )
}
