import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { invalidatePlaylists } from './invalidatePlaylists'
import { likedPlaylistsQuery } from './likedPlaylistsQuery'

/** Whether someone else's playlist is saved to the library, and a toggle. */
export const usePlaylistLike = (playlistId: string) => {
  const queryClient = useQueryClient()
  const { data: liked } = useQuery(likedPlaylistsQuery)
  const isLiked = liked?.some(({ id }) => id === playlistId) ?? false

  const { mutate, isPending } = useMutation({
    mutationFn: async (like: boolean) => {
      const params = { params: { path: { id: playlistId } } }
      unwrap(
        like
          ? await apiClient.POST('/api/v1/playlists/{id}/like', params)
          : await apiClient.DELETE('/api/v1/playlists/{id}/like', params),
      )
    },
    onSettled: () => invalidatePlaylists(queryClient),
  })

  return { isLiked, toggle: () => mutate(!isLiked), isPending }
}
