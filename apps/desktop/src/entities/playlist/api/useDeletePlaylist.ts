import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { invalidatePlaylists } from './invalidatePlaylists'

/** Deletes one of the listener's playlists. */
export const useDeletePlaylist = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (playlistId: string) => {
      unwrap(
        await apiClient.DELETE('/api/v1/playlists/{id}', { params: { path: { id: playlistId } } }),
      )
    },
    onSuccess: () => invalidatePlaylists(queryClient),
  })
}
