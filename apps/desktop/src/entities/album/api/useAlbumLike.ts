import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { likedAlbumsQuery } from './likedAlbumsQuery'

/** Whether an album is saved to the library, and a toggle. */
export const useAlbumLike = (albumId: string) => {
  const queryClient = useQueryClient()
  const { data: liked } = useQuery(likedAlbumsQuery)
  const isLiked = liked?.some(({ id }) => id === albumId) ?? false

  const { mutate, isPending } = useMutation({
    mutationFn: async (like: boolean) => {
      const params = { params: { path: { id: albumId } } }
      unwrap(
        like
          ? await apiClient.POST('/api/v1/albums/{id}/like', params)
          : await apiClient.DELETE('/api/v1/albums/{id}/like', params),
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: likedAlbumsQuery.queryKey }),
  })

  return { isLiked, toggle: () => mutate(!isLiked), isPending }
}
