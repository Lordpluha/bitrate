import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { followedArtistsQuery } from './followedArtistsQuery'

/** Whether the listener follows an artist, and a toggle that keeps the followed list in sync. */
export const useArtistFollow = (artistId: string) => {
  const queryClient = useQueryClient()
  const { data: followed } = useQuery(followedArtistsQuery)
  const isFollowing = followed?.some(({ id }) => id === artistId) ?? false

  const { mutate, isPending } = useMutation({
    mutationFn: async (follow: boolean) => {
      const params = { params: { path: { id: artistId } } }
      unwrap(
        follow
          ? await apiClient.POST('/api/v1/artists/{id}/follow', params)
          : await apiClient.DELETE('/api/v1/artists/{id}/follow', params),
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: followedArtistsQuery.queryKey }),
  })

  return { isFollowing, toggle: () => mutate(!isFollowing), isPending }
}
