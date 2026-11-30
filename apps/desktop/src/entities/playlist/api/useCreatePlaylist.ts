import { useMutation, useQueryClient } from '@tanstack/react-query'
import { rawRequest } from '@/shared/api/rawRequest'
import { readJson } from '@/shared/api/readJson'
import { playlistSchema } from '@/shared/api/schemas/playlist'
import { invalidatePlaylists } from './invalidatePlaylists'

export type CreatePlaylistInput = {
  title: string
  description?: string
}

/**
 * Creates a private playlist and resolves to it, so the caller can open it. The contract
 * declares no request body for this endpoint, hence the raw request.
 */
export const useCreatePlaylist = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ title, description }: CreatePlaylistInput) => {
      const response = await rawRequest({
        method: 'POST',
        path: '/api/v1/playlists',
        body: { title, description, isPublic: false },
      })
      return readJson(response, playlistSchema)
    },
    onSuccess: () => invalidatePlaylists(queryClient),
  })
}
