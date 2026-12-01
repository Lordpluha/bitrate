import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { likedTracksQuery } from './likedTracksQuery'

/** Whether a track is liked, and a toggle that refreshes the liked list afterwards. */
export const useTrackLike = (trackId: string | null) => {
  const queryClient = useQueryClient()
  const { data: liked } = useQuery(likedTracksQuery)
  const isLiked = trackId ? (liked?.some(({ id }) => id === trackId) ?? false) : false

  const { mutate, isPending } = useMutation({
    mutationFn: async (like: boolean) => {
      if (!trackId) return
      const params = { params: { path: { id: trackId } } }
      unwrap(
        like
          ? await apiClient.POST('/api/v1/tracks/{id}/like', params)
          : await apiClient.DELETE('/api/v1/tracks/{id}/like', params),
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: likedTracksQuery.queryKey }),
  })

  return { isLiked, toggle: () => mutate(!isLiked), isPending }
}
