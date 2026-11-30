import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { invalidatePlaylists } from './invalidatePlaylists'

export type UpdatePlaylistInput = {
  title: string
  description?: string
}

/** Renames a playlist or changes its description (the API replaces both with PUT). */
export const useUpdatePlaylist = (playlistId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ title, description }: UpdatePlaylistInput) => {
      unwrap(
        await apiClient.PUT('/api/v1/playlists/{id}', {
          params: { path: { id: playlistId } },
          body: { title, description },
        }),
      )
    },
    onSuccess: () => invalidatePlaylists(queryClient),
  })
}
