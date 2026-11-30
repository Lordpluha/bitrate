import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { invalidatePlaylists } from './invalidatePlaylists'

/** Adds tracks to a playlist and removes one, refreshing every playlist view afterwards. */
export const usePlaylistTracks = (playlistId: string) => {
  const queryClient = useQueryClient()
  const onSuccess = () => invalidatePlaylists(queryClient)

  const add = useMutation({
    mutationFn: async (trackIds: string[]) => {
      unwrap(
        await apiClient.POST('/api/v1/playlists/{id}/tracks', {
          params: { path: { id: playlistId } },
          body: { trackIds },
        }),
      )
    },
    onSuccess,
  })

  const remove = useMutation({
    mutationFn: async (trackId: string) => {
      unwrap(
        await apiClient.DELETE('/api/v1/playlists/{id}/tracks/{trackId}', {
          params: { path: { id: playlistId, trackId } },
        }),
      )
    },
    onSuccess,
  })

  return { add, remove }
}
